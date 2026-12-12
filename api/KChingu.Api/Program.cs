// KChingu engagement API: anonymous comments, reactions and popular pages.
// Runs behind Caddy on the same server as the static site: https://kchingu.net/api/...
//
// Privacy: raw IP addresses are never stored. A one-way hash of (secret salt + IP + user agent)
// is kept only to stop duplicate reactions and comment spam.

using System.Collections.Concurrent;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.Data.Sqlite;

var builder = WebApplication.CreateBuilder(args);
builder.Services.Configure<ForwardedHeadersOptions>(o => o.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto);
var app = builder.Build();
app.UseForwardedHeaders();

var dataDir = builder.Configuration["DataDir"] ?? Path.Combine(AppContext.BaseDirectory, "data");
Directory.CreateDirectory(dataDir);
var db = new Db(Path.Combine(dataDir, "kchingu.db"));
var salt = Db.LoadOrCreateSalt(Path.Combine(dataDir, "salt"));
var adminToken = builder.Configuration["AdminToken"];
var accounts = new AccountStore(Path.Combine(dataDir, "kchingu.db"), salt);
var lastComment = new ConcurrentDictionary<string, DateTime>();
var pwAttempts = new ConcurrentDictionary<string, (int Count, DateTime Since)>();

// Max 10 password tries per person per hour, so nobody can guess other people's passwords.
bool TooManyTries(string voter)
{
    var now = DateTime.UtcNow;
    var (count, since) = pwAttempts.GetValueOrDefault(voter, (0, now));
    if (now - since > TimeSpan.FromHours(1)) (count, since) = (0, now);
    pwAttempts[voter] = (count + 1, since);
    return count >= 10;
}

string Voter(HttpContext http)
{
    var raw = $"{salt}|{http.Connection.RemoteIpAddress}|{http.Request.Headers.UserAgent}";
    return Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(raw)))[..32];
}

// Admin = the X-Admin-Token header, or a signed-in account whose Google email is in AdminEmails (comma-separated, server config only).
var adminEmails = (builder.Configuration["AdminEmails"] ?? "").Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
    .Select(e => e.ToLowerInvariant()).ToHashSet();
bool IsAdmin(HttpRequest req) =>
    (!string.IsNullOrEmpty(adminToken) &&
     CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(req.Headers["X-Admin-Token"].ToString()), Encoding.UTF8.GetBytes(adminToken)))
    || (adminEmails.Count > 0 && accounts.UserFor(req) is { } uid && accounts.IsAdminUser(uid));

app.MapGet("/api/health", () => Results.Ok(new { ok = true }));

// Everything shown under a post or review: reaction counts + visible comments.
app.MapGet("/api/engagement", (string page, HttpRequest req) =>
    Rules.ValidPage(page) is not { } p ? Results.BadRequest() :
    Results.Ok(new { reactions = db.ReactionCounts(p), comments = db.Comments(p, accounts.UserFor(req)), views = db.Views(p) }));

app.MapPost("/api/reactions", (ReactionIn input, HttpContext http) =>
{
    if (Rules.ValidPage(input.Page) is not { } p || !Rules.Kinds.Contains(input.Kind)) return Results.BadRequest();
    db.AddReaction(p, input.Kind, Voter(http)); // one per person, page and kind (duplicates are ignored)
    return Results.Ok(new { reactions = db.ReactionCounts(p) });
});

app.MapPost("/api/comments", (CommentIn input, HttpContext http) =>
{
    if (Rules.ValidPage(input.Page) is not { } p) return Results.BadRequest(new { error = "page" });
    if (!string.IsNullOrEmpty(input.Website)) return Results.Ok(new { ok = true }); // honeypot: only bots fill it

    var text = (input.Text ?? "").Trim();
    var name = Rules.CleanName(input.Name);
    if (text.Length is < 2 or > 1000) return Results.BadRequest(new { error = "length" });
    if (Regex.Matches(text, @"https?://|www\.", RegexOptions.IgnoreCase).Count > 1) return Results.BadRequest(new { error = "links" });

    var voter = Voter(http);
    if (lastComment.TryGetValue(voter, out var last) && DateTime.UtcNow - last < TimeSpan.FromSeconds(30))
        return Results.Json(new { error = "slow" }, statusCode: 429);
    if (db.CommentsToday(voter) >= 20) return Results.Json(new { error = "limit" }, statusCode: 429);

    // Signed in: no password needed, the comment belongs to the account (edit/delete while signed in).
    if (accounts.UserFor(http.Request) is { } uid)
    {
        lastComment[voter] = DateTime.UtcNow;
        var display = Rules.CleanName(accounts.NameOf(uid)); // always the account nickname
        return Results.Ok(db.AddComment(p, display, text, voter, null, uid));
    }
    // New comments need a (free) account; old anonymous comments can still be edited/deleted with their password.
    return Results.Json(new { error = "login" }, statusCode: 401);
});

// Edit or delete your own comment with the password you set when posting.
app.MapPost("/api/comments/{id:long}/edit", (long id, CommentEdit input, HttpContext http) =>
{
    if (TooManyTries(Voter(http))) return Results.Json(new { error = "tries" }, statusCode: 429);
    var text = (input.Text ?? "").Trim();
    if (text.Length is < 2 or > 1000) return Results.BadRequest(new { error = "length" });
    if (Regex.Matches(text, @"https?://|www\.", RegexOptions.IgnoreCase).Count > 1) return Results.BadRequest(new { error = "links" });
    if (!db.IsOwner(id, accounts.UserFor(http.Request)) && !db.CheckPassword(id, input.Password)) return Results.Json(new { error = "wrongpw" }, statusCode: 403);
    db.EditComment(id, text);
    return Results.Ok(new { ok = true, text });
});

app.MapPost("/api/comments/{id:long}/delete", (long id, CommentEdit input, HttpContext http) =>
{
    if (TooManyTries(Voter(http))) return Results.Json(new { error = "tries" }, statusCode: 429);
    if (!db.IsOwner(id, accounts.UserFor(http.Request)) && !db.CheckPassword(id, input.Password)) return Results.Json(new { error = "wrongpw" }, statusCode: 403);
    db.DeleteComment(id);
    return Results.Ok(new { ok = true });
});

// Visitor stats without cookies or stored IPs: the visitor code changes every day,
// so a person can't be followed from one day to the next.
app.MapPost("/api/hit", (HitIn input, HttpContext http) =>
{
    var path = input.Path ?? "";
    if (path.Length > 200 || !Regex.IsMatch(path, @"^/[a-z0-9/_\-]*$") || path.StartsWith("/admin")) return Results.NoContent();
    var ua = http.Request.Headers.UserAgent.ToString();
    var day = DateTime.UtcNow.ToString("yyyy-MM-dd");
    // Bots are skipped but counted per day, so /admin/ can show how many were filtered.
    // Wd = the page's script saw an automated browser (navigator.webdriver: Puppeteer, Playwright, Selenium).
    if (BotFilter.IsBot(http.Request) || input.Wd == true) { db.AddBot(day); return Results.NoContent(); }
    string? refHost = null;
    // A click from one of our own pages is "internal", not "direct": otherwise every 2nd/3rd page view looked like direct traffic.
    if (Uri.TryCreate(input.Ref ?? "", UriKind.Absolute, out var r)) refHost = r.Host.EndsWith("kchingu.net") ? "internal" : r.Host.ToLowerInvariant();
    // Apps (Telegram, Instagram...) often hide the referrer; a utm_source tag still tells us where the visit came from.
    var utm = (input.Utm ?? "").Trim().ToLowerInvariant();
    if (refHost is null && Regex.IsMatch(utm, @"^[a-z0-9_.\-]{1,40}$")) refHost = "utm:" + utm;
    var visitor = Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes($"{salt}|{day}|{http.Connection.RemoteIpAddress}|{ua}")))[..24];
    db.AddHit(day, path, refHost, visitor);
    // Rough country: the browser's time zone (e.g. "Asia/Jakarta"), not the IP. Counted per day, never per visitor.
    var tz = input.Tz ?? "";
    if (Regex.IsMatch(tz, @"^[A-Za-z_]+(/[A-Za-z0-9_\-+]+){0,2}$") && tz.Length <= 40) db.AddTz(day, tz);
    return Results.NoContent();
});

// Clicks on affiliate / booking links (Klook, Airalo, Trip.com...): which page and which box sent them.
// Only page path, link host and box name are kept, counted per day: no visitor code, no IP.
app.MapPost("/api/out", (OutIn input, HttpContext http) =>
{
    var path = input.Path ?? ""; var host = (input.Host ?? "").ToLowerInvariant(); var box = input.Box ?? "";
    if (path.Length > 200 || !Regex.IsMatch(path, @"^/[a-z0-9/_\-]*$") || path.StartsWith("/admin")) return Results.NoContent();
    if (host.Length > 80 || !Regex.IsMatch(host, @"^[a-z0-9.\-]+$")) return Results.NoContent();
    if (!Regex.IsMatch(box, @"^[a-z0-9\-]{0,24}$")) box = "";
    if (BotFilter.IsBot(http.Request)) return Results.NoContent();
    db.AddOut(DateTime.UtcNow.ToString("yyyy-MM-dd"), path, host, box);
    return Results.NoContent();
});

app.MapGet("/api/admin/now", (HttpRequest req) => IsAdmin(req) ? Results.Ok(db.NowStats()) : Results.Unauthorized());
app.MapGet("/api/admin/stats", (HttpRequest req, int? days) => IsAdmin(req) ? Results.Ok(db.Stats(Math.Clamp(days ?? 30, 1, 400))) : Results.Unauthorized());

// Fan polls (/vote/): one vote per person, item and day; totals are public. Rankings run per calendar month (UTC):
// "counts" is this month, "prev" the final top 3 of last month (hall of fame), "prevTotal" all of last month's votes.
string IpKey(HttpContext http) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes($"{salt}|{http.Connection.RemoteIpAddress}")))[..32];
// One click, no sign-in (a login wall stopped almost everyone from voting): one vote per voter, item and day.
// Signed-in readers vote as their account; everyone else as the same salted IP + browser hash used for reactions.
string Voter4Votes(HttpContext http) => accounts.UserFor(http.Request) is { } uid ? "u:" + uid : "a:" + Voter(http);
app.MapGet("/api/votes", (string board, HttpContext http) =>
    !Rules.Boards.Contains(board) ? Results.BadRequest() :
    Results.Ok(VoteState(board, Voter4Votes(http))));
object VoteState(string board, string voter)
{
    var now = DateTime.UtcNow; var month = now.ToString("yyyy-MM"); var prevMonth = now.AddMonths(-1).ToString("yyyy-MM");
    var prevCounts = db.VoteCounts(board, prevMonth);
    var prev = prevCounts.OrderByDescending(x => x.Value).Take(3).Select(x => new { item = x.Key, votes = x.Value });
    // prevTotal = all of last month's votes on this board, so result cards (tools/make_vote_cards.cjs) can show a share in %.
    return new { month, prevMonth, counts = db.VoteCounts(board, month), prev, prevTotal = prevCounts.Values.Sum(), today = db.VotedToday(board, voter) };
}
app.MapPost("/api/votes", (VoteIn input, HttpContext http) =>
{
    if (!Rules.Boards.Contains(input.Board) || !Rules.ItemPattern.IsMatch(input.Item ?? "")) return Results.BadRequest();
    var voter = Voter4Votes(http);
    if (db.IpVotesToday(IpKey(http)) >= 300) return Results.StatusCode(429); // anti-abuse per network (many accounts on one network)
    db.AddVote(input.Board, input.Item!, voter, IpKey(http));
    return Results.Ok(VoteState(input.Board, voter));
});

// K-pop bias world cup (/kpop-bias-game/): one row per finished game and one per 1:1 match, so the site can show
// each member's win share and 1:1 win rate (week / month / all time). No sign-in; voter = the same salted hash as votes.
// Limits: 30 games per voter and 150 per network per day; a game is 3-127 matches between valid item ids.
var wcCache = new ConcurrentDictionary<string, (DateTime At, object Data)>();
app.MapPost("/api/worldcup", (WorldCupIn input, HttpContext http) =>
{
    var m = input.Matches;
    if (!Rules.ItemPattern.IsMatch(input.Set ?? "") || m is null || m.Length < 3 || m.Length > 127) return Results.BadRequest();
    if (m.Any(x => x is null || x.Length != 2 || !Rules.ItemPattern.IsMatch(x[0] ?? "") || !Rules.ItemPattern.IsMatch(x[1] ?? "") || x[0] == x[1])) return Results.BadRequest();
    // A real bracket: n players, n-1 matches, every loser loses once, the last winner never loses.
    var losers = m.Select(x => x[1]).ToList(); var champ = m[^1][0];
    if (losers.Distinct().Count() != losers.Count || losers.Contains(champ)) return Results.BadRequest();
    var voter = Voter4Votes(http); var ip = IpKey(http);
    if (db.WorldCupGamesToday(voter, ip) is var (mine, net) && (mine >= 30 || net >= 150)) return Results.StatusCode(429);
    db.AddWorldCup(input.Set!, champ, m.Select(x => (x[0], x[1])).ToList(), voter, ip);
    wcCache.Clear();
    return Results.Ok(new { ok = true });
});
app.MapGet("/api/worldcup/stats", (string? period) =>
{
    var p = period is "week" or "all" ? period : "month";
    if (wcCache.TryGetValue(p, out var c) && DateTime.UtcNow - c.At < TimeSpan.FromSeconds(60)) return Results.Ok(c.Data);
    var since = p switch { "week" => DateTime.UtcNow.AddDays(-6).ToString("yyyy-MM-dd"), "all" => "0000", _ => DateTime.UtcNow.ToString("yyyy-MM-01") };
    var data = db.WorldCupStats(since);
    wcCache[p] = (DateTime.UtcNow, data);
    return Results.Ok(data);
});

// K-pop dream group maker (/kpop-dream-group/): one row per finished line-up and one per role pick, so the site can show how
// many fans put a member in a role (month / all time). The group name stays in the browser. Same voter hash and limits as the world cup.
var dgCache = new ConcurrentDictionary<string, (DateTime At, object Data)>();
app.MapPost("/api/dreamgroup", (DreamGroupIn input, HttpContext http) =>
{
    var p = input.Picks;
    if (input.Kind is not ("girl" or "boy" or "mix") || p is null || p.Length != Rules.DreamRoles.Length) return Results.BadRequest();
    if (p.Any(x => x is null || x.Length != 2 || !Rules.ItemPattern.IsMatch(x[1] ?? ""))) return Results.BadRequest();
    // Every role exactly once, five different members.
    if (!p.Select(x => x[0]).OrderBy(x => x).SequenceEqual(Rules.DreamRoles.OrderBy(x => x)) || p.Select(x => x[1]).Distinct().Count() != p.Length) return Results.BadRequest();
    var voter = Voter4Votes(http); var ip = IpKey(http);
    if (db.DreamGroupsToday(voter, ip) is var (mine, net) && (mine >= 30 || net >= 150)) return Results.StatusCode(429);
    db.AddDreamGroup(input.Kind!, p.Select(x => (x[0], x[1])).ToList(), voter, ip);
    dgCache.Clear();
    return Results.Ok(new { ok = true });
});
app.MapGet("/api/dreamgroup/stats", (string? period) =>
{
    var p = period == "all" ? "all" : "month";
    if (dgCache.TryGetValue(p, out var c) && DateTime.UtcNow - c.At < TimeSpan.FromSeconds(60)) return Results.Ok(c.Data);
    var data = db.DreamGroupStats(p == "all" ? "0000" : DateTime.UtcNow.ToString("yyyy-MM-01"));
    dgCache[p] = (DateTime.UtcNow, data);
    return Results.Ok(data);
});

// K-pop trainee game (/kpop-trainee/): weekly group ranking. The game lives in localStorage; the browser sends its group's
// leader name, top level, member count and the EXP earned this week under a random id (no sign-in). Values are clamped,
// names are cut to 14 characters and rude names become "Trainee". One update per browser every 10 s. Resets every ISO week (UTC).
var trCache = new ConcurrentDictionary<string, (DateTime At, object Data)>();
var trLast = new ConcurrentDictionary<string, DateTime>();
string TrWeek() { var d = DateTime.UtcNow; return $"{System.Globalization.ISOWeek.GetYear(d)}-W{System.Globalization.ISOWeek.GetWeekOfYear(d):00}"; }
app.MapPost("/api/trainee", (TraineeIn t, HttpContext http) =>
{
    if (t.Id is null || !Rules.TraineeId.IsMatch(t.Id) || t.G is not ("f" or "m")) return Results.BadRequest();
    var voter = Voter(http); var now = DateTime.UtcNow;
    if (trLast.TryGetValue(voter + t.Id, out var at) && now - at < TimeSpan.FromSeconds(10)) return Results.StatusCode(429);
    trLast[voter + t.Id] = now;
    if (trLast.Count > 50_000) trLast.Clear();
    var week = TrWeek();
    if (t.Week is not null && t.Week != week) return Results.Ok(db.TraineeRank(week, t.Id)); // last week's EXP from a tab left open over Monday
    int lv = Math.Clamp(t.Lv, 1, 999), members = Math.Clamp(t.Members, 1, 4), score = Math.Clamp(t.Xp, 0, 5_000_000);
    db.UpsertTrainee(week, t.Id, Rules.TraineeName(t.Name), t.G, lv, members, score, voter);
    trCache.Clear();
    return Results.Ok(db.TraineeRank(week, t.Id));
});
app.MapGet("/api/trainee/top", (string? id) =>
{
    var week = TrWeek();
    if (!trCache.TryGetValue(week, out var c) || DateTime.UtcNow - c.At > TimeSpan.FromSeconds(30)) { c = (DateTime.UtcNow, db.TraineeTop(week, 20)); trCache[week] = c; }
    var me = id is not null && Rules.TraineeId.IsMatch(id) ? db.TraineeRank(week, id) : null;
    return Results.Ok(new { week, top = c.Data, me });
});
app.MapGet("/api/admin/trainee", (HttpRequest req) => IsAdmin(req) ? Results.Ok(db.TraineeAdmin(TrWeek())) : Results.Unauthorized());
app.MapPost("/api/admin/trainee/{row:long}/hide", (long row, HttpRequest req) =>
{
    if (!IsAdmin(req)) return Results.Unauthorized();
    db.HideTrainee(row); trCache.Clear(); return Results.Ok(new { ok = true });
});

// Most loved pages (reactions + comments), for the "popular" box on the home page.
app.MapGet("/api/popular", (int? limit) => Results.Ok(db.Popular(Math.Clamp(limit ?? 6, 1, 20))));

// Most read posts and reviews of the last N days (page paths only, in order; no counts are shared).
app.MapGet("/api/trending", (int? days) => Results.Ok(db.Trending(Math.Clamp(days ?? 7, 1, 30))));

// Moderation (needs the X-Admin-Token header; disabled when no token is configured).
app.MapGet("/api/admin/comments", (HttpRequest req) => IsAdmin(req) ? Results.Ok(db.RecentComments(200)) : Results.Unauthorized());
app.MapPost("/api/admin/comments/{id:long}/hide", (long id, HttpRequest req) =>
{
    if (!IsAdmin(req)) return Results.Unauthorized();
    db.SetHidden(id, true); return Results.Ok();
});
app.MapPost("/api/admin/comments/{id:long}/show", (long id, HttpRequest req) =>
{
    if (!IsAdmin(req)) return Results.Unauthorized();
    db.SetHidden(id, false); return Results.Ok();
});

// ---- "Check my Korean" (첨삭) ----
var corrections = new CorrectionStore(Path.Combine(dataDir, "kchingu.db"));
corrections.DeleteOld();
var ai = new CorrectionAi(builder.Configuration["AnthropicApiKey"], builder.Configuration["CorrectionModel"], app.Logger);
var mailer = new Mailer(builder.Configuration, app.Logger);
var autoSend = builder.Configuration["CorrectionAuto"] == "true";
var siteUrl = builder.Configuration["SiteUrl"] ?? "https://kchingu.net";
string ResultLink(string token, string lang) => $"{siteUrl}{(lang == "ko" ? "/ko" : "")}/correct/result/?t={token}";

app.MapPost("/api/corrections", (CorrectionIn input, HttpContext http) =>
{
    if (!string.IsNullOrEmpty(input.Website)) return Results.Ok(new { token = "" }); // honeypot
    var text = (input.Text ?? "").Trim();
    var email = (input.Email ?? "").Trim();
    var question = (input.Question ?? "").Trim();
    var lang = input.Lang == "ko" ? "ko" : "en";
    if (text.Length is < 5 or > 600) return Results.BadRequest(new { error = "length" });
    if (!CorrectionRules.HasKorean(text)) return Results.BadRequest(new { error = "korean" });
    if (email.Length > 0 && !CorrectionRules.ValidEmail(email)) return Results.BadRequest(new { error = "email" });
    if (accounts.UserFor(http.Request) is not { } uid) return Results.Json(new { error = "login" }, statusCode: 401);
    if (question.Length > 300) return Results.BadRequest(new { error = "length" });
    var voter = "u:" + uid; // limits count per account
    // One free correction per person per day, plus one bonus for finishing the expert quiz (honour system: the quiz runs in the browser).
    if (corrections.TodayCount(voter) >= (input.Bonus ? 2 : 1)) return Results.Json(new { error = "limit" }, statusCode: 429);
    var nick = Rules.CleanName(accounts.NameOf(uid));
    var (id, token) = corrections.Add(voter, nick, email, text, question.Length > 0 ? question : null, lang, input.Bonus, uid);

    // Draft in the background so the visitor doesn't wait.
    _ = Task.Run(async () =>
    {
        var draft = await ai.Draft(text, question, lang);
        if (draft is null) return;
        corrections.SaveResult(id, draft, "drafted");
        if (autoSend)
        {
            corrections.MarkSent(id);
            if (email.Length > 0) await mailer.SendCorrection(email, nick, lang, ResultLink(token, lang), draft);
        }
    });
    return Results.Ok(new { token });
});

app.MapGet("/api/corrections/{token}", (string token) =>
    token.Length == 32 && corrections.Public(token) is { } c ? Results.Ok(c) : Results.NotFound());

app.MapGet("/api/admin/corrections", (HttpRequest req) =>
    IsAdmin(req) ? Results.Ok(new { items = corrections.Recent(100), ai = ai.Enabled, email = mailer.Enabled, auto = autoSend }) : Results.Unauthorized());

app.MapPost("/api/admin/corrections/{id:long}/draft", async (long id, HttpRequest req) =>
{
    if (!IsAdmin(req)) return Results.Unauthorized();
    if (corrections.Get(id) is not { } c) return Results.NotFound();
    var draft = await ai.Draft(c.Text, c.Question, c.Lang);
    if (draft is null) return Results.Json(new { error = ai.Enabled ? "ai-failed" : "ai-off" }, statusCode: 503);
    corrections.SaveResult(id, draft, c.Status == "sent" ? "sent" : "drafted");
    return Results.Ok(draft);
});

app.MapPost("/api/admin/corrections/{id:long}", async (long id, CorrectionReview input, HttpRequest req) =>
{
    if (!IsAdmin(req)) return Results.Unauthorized();
    if (corrections.Get(id) is not { } c) return Results.NotFound();
    var result = new CorrectionResult((input.Corrected ?? "").Trim(), (input.Natural ?? "").Trim(), (input.Overall ?? "").Trim(), input.Points ?? []);
    if (result.Corrected.Length == 0) return Results.BadRequest(new { error = "empty" });
    corrections.SaveResult(id, result, c.Status == "sent" ? "sent" : "drafted");
    var emailed = false;
    if (input.Send)
    {
        corrections.MarkSent(id);
        if (c.Email.Length > 0) emailed = await mailer.SendCorrection(c.Email, c.Name, c.Lang, ResultLink(c.Token, c.Lang), result);
    }
    return Results.Ok(new { ok = true, emailed, link = ResultLink(c.Token, c.Lang) });
});

// ---- "Ask a Korean" ----
var questions = new QuestionStore(Path.Combine(dataDir, "kchingu.db"));
questions.DeleteOld();

app.MapPost("/api/questions", (QuestionIn input, HttpContext http) =>
{
    if (!string.IsNullOrEmpty(input.Website)) return Results.Ok(new { ok = true }); // honeypot
    var text = (input.Text ?? "").Trim();
    if (text.Length is < 10 or > 800) return Results.BadRequest(new { error = "length" });
    var topic = QuestionStore.Topics.Contains(input.Topic) ? input.Topic! : "other";
    if (accounts.UserFor(http.Request) is not { } uid) return Results.Json(new { error = "login" }, statusCode: 401);
    var voter = "u:" + uid;
    if (questions.TodayCount(voter) >= 3) return Results.Json(new { error = "limit" }, statusCode: 429);
    questions.Add(voter, Rules.CleanName(accounts.NameOf(uid)), topic, text, input.Lang == "ko" ? "ko" : "en", uid);
    return Results.Ok(new { ok = true });
});

// My KChingu: your own questions and corrections.
app.MapGet("/api/me/activity", (HttpRequest req) =>
    accounts.UserFor(req) is { } uid ? Results.Ok(new { questions = questions.Mine(uid), corrections = corrections.Mine(uid) }) : Results.Unauthorized());

app.MapGet("/api/questions", (int? limit) => Results.Ok(questions.Answered(Math.Clamp(limit ?? 50, 1, 200))));

app.MapGet("/api/admin/questions", (HttpRequest req) => IsAdmin(req) ? Results.Ok(questions.Recent(200)) : Results.Unauthorized());

app.MapPost("/api/admin/questions/{id:long}", (long id, QuestionReview input, HttpRequest req) =>
{
    if (!IsAdmin(req)) return Results.Unauthorized();
    var status = input.Status is "answered" or "skipped" or "new" ? input.Status : "new";
    var answer = (input.Answer ?? "").Trim();
    if (status == "answered" && answer.Length == 0) return Results.BadRequest(new { error = "empty" });
    var text = string.IsNullOrWhiteSpace(input.Text) ? null : input.Text.Trim();
    return questions.Review(id, status, answer.Length > 0 ? answer : null, text) ? Results.Ok(new { ok = true }) : Results.NotFound();
});

app.MapPost("/api/admin/questions/{id:long}/delete", (long id, HttpRequest req) =>
{
    if (!IsAdmin(req)) return Results.Unauthorized();
    questions.Delete(id); return Results.Ok(new { ok = true });
});

// ---- Real flight prices for /my-trip/ ----
var flights = new FlightPrices(builder.Configuration["TravelpayoutsToken"], builder.Configuration["TravelpayoutsMarker"] ?? "815061", app.Logger);
var flightCalls = new ConcurrentDictionary<string, (int Count, DateTime Since)>();
app.MapGet("/api/flights", async (string? from, string? to, string? depart, string? ret, string? cur, HttpContext http) =>
{
    from = from?.ToUpperInvariant(); to = to?.ToUpperInvariant();
    if (!FlightPrices.ValidAirport(from) || !FlightPrices.ValidAirport(to) || !FlightPrices.ValidDate(depart) || (ret is not null && !FlightPrices.ValidDate(ret)))
        return Results.BadRequest(new { error = "input" });
    // 30 searches per person per hour is plenty for planning one trip.
    var v = Voter(http); var now = DateTime.UtcNow; var (n, since) = flightCalls.GetValueOrDefault(v, (0, now));
    if (now - since > TimeSpan.FromHours(1)) (n, since) = (0, now);
    if (n >= 30) return Results.Json(new { error = "limit" }, statusCode: 429);
    flightCalls[v] = (n + 1, since);
    return Results.Ok(await flights.Search(from!, to!, depart!, ret, FlightPrices.Cur(cur)));
});

// "My KChingu" accounts: Google sign-in, synced saved items / trip cart / Korean progress (see Accounts.cs).
app.MapAccounts(accounts, builder.Configuration["GoogleClientId"], IsAdmin, adminEmails);

// Weekly "My groups' news" email (off unless DigestOn=true and SMTP is set; see Digest.cs).
var digest = new Digest(Path.Combine(dataDir, "kchingu.db"), salt, siteUrl, mailer, builder.Configuration, app.Logger);
digest.Start(app.Lifetime.ApplicationStopping);
app.MapDigest(digest, accounts, IsAdmin);

app.Run();

record ReactionIn(string Page, string Kind);
record VoteIn(string Board, string? Item);
record WorldCupIn(string? Set, string[][]? Matches);
record DreamGroupIn(string? Kind, string[][]? Picks);
record TraineeIn(string? Id, string? Name, string? G, int Lv, int Members, int Xp, string? Week);
record HitIn(string? Path, string? Ref, string? Utm, string? Tz, bool? Wd);
record OutIn(string? Path, string? Host, string? Box);
record CommentIn(string Page, string? Name, string? Text, string? Website, string? Password);
record CommentEdit(string? Password, string? Text);
record CommentOut(long Id, string Name, string Text, DateTime CreatedAt, bool Editable, bool Edited, bool Member = false, bool Mine = false);
record AdminComment(long Id, string Page, string Name, string Text, DateTime CreatedAt, bool Hidden);
record PopularOut(string Page, long Score, long Reactions, long Comments);

static class Passwords
{
    // PBKDF2-SHA256, random salt per comment. Stored as "iterations.salt.hash" (base64).
    const int Iterations = 100_000;
    public static string Hash(string password)
    {
        var salt = RandomNumberGenerator.GetBytes(16);
        var hash = Rfc2898DeriveBytes.Pbkdf2(password, salt, Iterations, HashAlgorithmName.SHA256, 32);
        return $"{Iterations}.{Convert.ToBase64String(salt)}.{Convert.ToBase64String(hash)}";
    }
    public static bool Verify(string password, string stored)
    {
        var parts = stored.Split('.');
        if (parts.Length != 3 || !int.TryParse(parts[0], out var it)) return false;
        var hash = Rfc2898DeriveBytes.Pbkdf2(password, Convert.FromBase64String(parts[1]), it, HashAlgorithmName.SHA256, 32);
        return CryptographicOperations.FixedTimeEquals(hash, Convert.FromBase64String(parts[2]));
    }
}

static class Rules
{
    public static readonly HashSet<string> Boards = ["boy-groups", "girl-groups", "male-stars", "female-stars", "worldcup"]; // worldcup: winners of /kpop-bias-game/ (item = <group>--<member>)
    public static readonly string[] DreamRoles = ["leader", "vocal", "dance", "rap", "visual"]; // /kpop-dream-group/ roles (DreamGroupPage.astro)
    public static readonly Regex ItemPattern = new(@"^[a-z0-9-]{1,40}$", RegexOptions.Compiled);
    public static readonly HashSet<string> Kinds = ["heart", "laugh", "useful", "vote-a", "vote-b", "vote-c", "vote-d"]; // vote-a..d: one-click polls in posts (2-4 options)
    static readonly Regex PagePattern = new(@"^/((ko|es|id|vi)/)?(posts|title)/[a-z0-9-]{1,80}/$", RegexOptions.Compiled);

    public static readonly Regex TraineeId = new(@"^[a-z0-9]{8,32}$", RegexOptions.Compiled);
    // rude stage names in the public trainee ranking are shown as "Trainee" (small list; admins can hide more via /api/admin/trainee)
    static readonly Regex RudeName = new(@"fuck|shit|bitch|cunt|nigg|fag|porn|sex|rape|nazi|hitler|씨발|시발|ㅅㅂ|병신|ㅂㅅ|좆|존나|개새|섹스|보지|자지|느금|애미|니애미", RegexOptions.Compiled | RegexOptions.IgnoreCase);
    public static string TraineeName(string? name)
    {
        var n = Regex.Replace(Regex.Replace(name ?? "", @"[<>\p{C}]", ""), @"\s+", " ").Trim();
        if (n.Length > 14) n = n[..14];
        return n.Length == 0 || RudeName.IsMatch(Regex.Replace(n, @"[\s._\-*]", "")) ? "Trainee" : n;
    }

    public static string? ValidPage(string? page) => page is not null && PagePattern.IsMatch(page) ? page : null;

    public static string CleanName(string? name)
    {
        var n = Regex.Replace((name ?? "").Trim(), @"\s+", " ");
        if (n.Length > 30) n = n[..30];
        return n.Length == 0 ? "anonymous chingu" : n;
    }
}

sealed class Db
{
    readonly string cs;

    public Db(string path)
    {
        cs = new SqliteConnectionStringBuilder { DataSource = path }.ToString();
        Exec("""
            PRAGMA journal_mode=WAL;
            CREATE TABLE IF NOT EXISTS comments (
              id INTEGER PRIMARY KEY AUTOINCREMENT, page TEXT NOT NULL, name TEXT NOT NULL, text TEXT NOT NULL,
              voter TEXT NOT NULL, created_at TEXT NOT NULL, hidden INTEGER NOT NULL DEFAULT 0);
            CREATE INDEX IF NOT EXISTS ix_comments_page ON comments(page, hidden, created_at);
            CREATE TABLE IF NOT EXISTS reactions (
              page TEXT NOT NULL, kind TEXT NOT NULL, voter TEXT NOT NULL, created_at TEXT NOT NULL,
              PRIMARY KEY (page, kind, voter));
            """);
        // Migrations for databases created by older versions.
        Exec("""
            CREATE TABLE IF NOT EXISTS hits (day TEXT NOT NULL, path TEXT NOT NULL, ref TEXT NOT NULL DEFAULT '', views INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, path, ref));
            CREATE TABLE IF NOT EXISTS visitors (day TEXT NOT NULL, visitor TEXT NOT NULL, PRIMARY KEY (day, visitor));
            CREATE TABLE IF NOT EXISTS daily (day TEXT PRIMARY KEY, visitors INTEGER NOT NULL DEFAULT 0);
            CREATE TABLE IF NOT EXISTS votes (board TEXT NOT NULL, item TEXT NOT NULL, voter TEXT NOT NULL, ip TEXT NOT NULL, day TEXT NOT NULL, PRIMARY KEY (board, item, voter, day));
            CREATE INDEX IF NOT EXISTS ix_votes_ip ON votes(ip, day);
            CREATE TABLE IF NOT EXISTS outclicks (day TEXT NOT NULL, path TEXT NOT NULL, host TEXT NOT NULL, box TEXT NOT NULL DEFAULT '', clicks INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, path, host, box));
            CREATE TABLE IF NOT EXISTS tzs (day TEXT NOT NULL, tz TEXT NOT NULL, views INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, tz));
            CREATE TABLE IF NOT EXISTS wc_games (id INTEGER PRIMARY KEY AUTOINCREMENT, day TEXT NOT NULL, set_id TEXT NOT NULL, winner TEXT NOT NULL, voter TEXT NOT NULL, ip TEXT NOT NULL);
            CREATE INDEX IF NOT EXISTS ix_wc_games_day ON wc_games(day);
            CREATE TABLE IF NOT EXISTS wc_matches (game INTEGER NOT NULL, day TEXT NOT NULL, winner TEXT NOT NULL, loser TEXT NOT NULL);
            CREATE INDEX IF NOT EXISTS ix_wc_matches_day ON wc_matches(day);
            CREATE TABLE IF NOT EXISTS dg_teams (id INTEGER PRIMARY KEY AUTOINCREMENT, day TEXT NOT NULL, kind TEXT NOT NULL, voter TEXT NOT NULL, ip TEXT NOT NULL);
            CREATE INDEX IF NOT EXISTS ix_dg_teams_day ON dg_teams(day);
            CREATE TABLE IF NOT EXISTS dg_picks (team INTEGER NOT NULL, day TEXT NOT NULL, kind TEXT NOT NULL, role TEXT NOT NULL, item TEXT NOT NULL);
            CREATE INDEX IF NOT EXISTS ix_dg_picks_day ON dg_picks(day);
            CREATE TABLE IF NOT EXISTS tr_week (week TEXT NOT NULL, pid TEXT NOT NULL, name TEXT NOT NULL, g TEXT NOT NULL, lv INTEGER NOT NULL,
              members INTEGER NOT NULL, score INTEGER NOT NULL, voter TEXT NOT NULL, updated TEXT NOT NULL, hidden INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (week, pid));
            CREATE INDEX IF NOT EXISTS ix_tr_week_score ON tr_week(week, hidden, score);
            """);
        var cols = Query("PRAGMA table_info(comments)", r => r.GetString(1)).ToHashSet();
        if (!cols.Contains("pw_hash")) Exec("ALTER TABLE comments ADD COLUMN pw_hash TEXT");
        if (!cols.Contains("edited_at")) Exec("ALTER TABLE comments ADD COLUMN edited_at TEXT");
        if (!cols.Contains("user_id")) Exec("ALTER TABLE comments ADD COLUMN user_id TEXT");
        // Page views per visitor code (today only) and views dropped from heavy visitors (likely bots).
        if (!Query("PRAGMA table_info(visitors)", r => r.GetString(1)).Contains("views")) Exec("ALTER TABLE visitors ADD COLUMN views INTEGER NOT NULL DEFAULT 0");
        // Minute of the UTC day of a visitor's first view, for "yesterday by this time" on the owner's home counter.
        if (!Query("PRAGMA table_info(visitors)", r => r.GetString(1)).Contains("first_min")) Exec("ALTER TABLE visitors ADD COLUMN first_min INTEGER");
        var dailyCols = Query("PRAGMA table_info(daily)", r => r.GetString(1)).ToHashSet();
        if (!dailyCols.Contains("dropped")) Exec("ALTER TABLE daily ADD COLUMN dropped INTEGER NOT NULL DEFAULT 0");
        // Page views skipped as bots (bot user agent, missing browser headers, or an automated browser).
        if (!dailyCols.Contains("bots")) Exec("ALTER TABLE daily ADD COLUMN bots INTEGER NOT NULL DEFAULT 0");
    }

    public static string LoadOrCreateSalt(string path)
    {
        if (File.Exists(path)) return File.ReadAllText(path).Trim();
        var s = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        File.WriteAllText(path, s);
        return s;
    }

    SqliteConnection Open() { var c = new SqliteConnection(cs); c.Open(); return c; }

    void Exec(string sql, params (string, object)[] args)
    {
        using var c = Open(); using var cmd = c.CreateCommand();
        cmd.CommandText = sql; foreach (var (k, v) in args) cmd.Parameters.AddWithValue(k, v);
        cmd.ExecuteNonQuery();
    }

    List<T> Query<T>(string sql, Func<SqliteDataReader, T> map, params (string, object)[] args)
    {
        using var c = Open(); using var cmd = c.CreateCommand();
        cmd.CommandText = sql; foreach (var (k, v) in args) cmd.Parameters.AddWithValue(k, v);
        using var r = cmd.ExecuteReader(); var list = new List<T>();
        while (r.Read()) list.Add(map(r));
        return list;
    }

    static DateTime When(SqliteDataReader r, int i) => DateTime.Parse(r.GetString(i), null, System.Globalization.DateTimeStyles.RoundtripKind);

    // Total page views of a page in all languages (/posts/x/ and /ko/posts/x/), from the cookie-free hit counter.
    public long Views(string page)
    {
        var p = page.StartsWith("/ko/") ? page[3..] : page;
        var bare = p.TrimEnd('/');
        return Query("SELECT COALESCE(SUM(views),0) FROM hits WHERE path IN ($a,$b,$c,$d)", r => r.GetInt64(0),
            ("$a", p), ("$b", "/ko" + p), ("$c", bare), ("$d", "/ko" + bare)).FirstOrDefault();
    }

    public Dictionary<string, long> ReactionCounts(string page)
    {
        var counts = Rules.Kinds.ToDictionary(k => k, _ => 0L);
        foreach (var (kind, n) in Query("SELECT kind, COUNT(*) FROM reactions WHERE page=$p GROUP BY kind", r => (r.GetString(0), r.GetInt64(1)), ("$p", page)))
            counts[kind] = n;
        return counts;
    }

    static string Today() => DateTime.UtcNow.ToString("yyyy-MM-dd");
    /// <summary>Vote totals for one board in one month ("yyyy-MM"; day is stored as "yyyy-MM-dd").</summary>
    public Dictionary<string, long> VoteCounts(string board, string month) =>
        Query("SELECT item, COUNT(*) FROM votes WHERE board=$b AND substr(day, 1, 7)=$m GROUP BY item", r => (r.GetString(0), r.GetInt64(1)), ("$b", board), ("$m", month)).ToDictionary(x => x.Item1, x => x.Item2);
    public List<string> VotedToday(string board, string voter) =>
        Query("SELECT item FROM votes WHERE board=$b AND voter=$v AND day=$d", r => r.GetString(0), ("$b", board), ("$v", voter), ("$d", Today()));
    public long IpVotesToday(string ip) => Query("SELECT COUNT(*) FROM votes WHERE ip=$i AND day=$d", r => r.GetInt64(0), ("$i", ip), ("$d", Today()))[0];
    public (long Mine, long Net) WorldCupGamesToday(string voter, string ip) =>
        Query("SELECT COALESCE(SUM(voter=$v),0), COUNT(*) FROM wc_games WHERE day=$d AND (voter=$v OR ip=$i)", r => (r.GetInt64(0), r.GetInt64(1)), ("$v", voter), ("$i", ip), ("$d", Today()))[0];
    public void AddWorldCup(string set, string winner, List<(string W, string L)> matches, string voter, string ip)
    {
        using var c = Open(); using var tx = c.BeginTransaction();
        using var g = c.CreateCommand(); g.Transaction = tx;
        g.CommandText = "INSERT INTO wc_games(day, set_id, winner, voter, ip) VALUES($d,$s,$w,$v,$i) RETURNING id";
        g.Parameters.AddWithValue("$d", Today()); g.Parameters.AddWithValue("$s", set); g.Parameters.AddWithValue("$w", winner); g.Parameters.AddWithValue("$v", voter); g.Parameters.AddWithValue("$i", ip);
        var id = (long)g.ExecuteScalar()!;
        using var m = c.CreateCommand(); m.Transaction = tx;
        m.CommandText = "INSERT INTO wc_matches(game, day, winner, loser) VALUES($g,$d,$w,$l)";
        var pg = m.Parameters.AddWithValue("$g", id); var pd = m.Parameters.AddWithValue("$d", Today());
        var pw = m.Parameters.Add("$w", SqliteType.Text); var pl = m.Parameters.Add("$l", SqliteType.Text);
        foreach (var (w, l) in matches) { pw.Value = w; pl.Value = l; m.ExecuteNonQuery(); }
        tx.Commit();
    }
    /// <summary>World cup totals since a day ("yyyy-MM-dd"): games, wins per item, and [won, played] 1:1 matches per item.</summary>
    public object WorldCupStats(string since)
    {
        var games = Query("SELECT COUNT(*) FROM wc_games WHERE day >= $s", r => r.GetInt64(0), ("$s", since))[0];
        var wins = Query("SELECT winner, COUNT(*) FROM wc_games WHERE day >= $s GROUP BY winner", r => (r.GetString(0), r.GetInt64(1)), ("$s", since)).ToDictionary(x => x.Item1, x => x.Item2);
        var won = Query("SELECT winner, COUNT(*) FROM wc_matches WHERE day >= $s GROUP BY winner", r => (r.GetString(0), r.GetInt64(1)), ("$s", since)).ToDictionary(x => x.Item1, x => x.Item2);
        var lost = Query("SELECT loser, COUNT(*) FROM wc_matches WHERE day >= $s GROUP BY loser", r => (r.GetString(0), r.GetInt64(1)), ("$s", since)).ToDictionary(x => x.Item1, x => x.Item2);
        var matches = won.Keys.Union(lost.Keys).ToDictionary(k => k, k => new[] { won.GetValueOrDefault(k), won.GetValueOrDefault(k) + lost.GetValueOrDefault(k) });
        return new { since, games, wins, matches };
    }
    public (long Mine, long Net) DreamGroupsToday(string voter, string ip) =>
        Query("SELECT COALESCE(SUM(voter=$v),0), COUNT(*) FROM dg_teams WHERE day=$d AND (voter=$v OR ip=$i)", r => (r.GetInt64(0), r.GetInt64(1)), ("$v", voter), ("$i", ip), ("$d", Today()))[0];
    public void AddDreamGroup(string kind, List<(string Role, string Item)> picks, string voter, string ip)
    {
        using var c = Open(); using var tx = c.BeginTransaction();
        using var g = c.CreateCommand(); g.Transaction = tx;
        g.CommandText = "INSERT INTO dg_teams(day, kind, voter, ip) VALUES($d,$k,$v,$i) RETURNING id";
        g.Parameters.AddWithValue("$d", Today()); g.Parameters.AddWithValue("$k", kind); g.Parameters.AddWithValue("$v", voter); g.Parameters.AddWithValue("$i", ip);
        var id = (long)g.ExecuteScalar()!;
        using var m = c.CreateCommand(); m.Transaction = tx;
        m.CommandText = "INSERT INTO dg_picks(team, day, kind, role, item) VALUES($t,$d,$k,$r,$x)";
        m.Parameters.AddWithValue("$t", id); m.Parameters.AddWithValue("$d", Today()); m.Parameters.AddWithValue("$k", kind);
        var pr = m.Parameters.Add("$r", SqliteType.Text); var px = m.Parameters.Add("$x", SqliteType.Text);
        foreach (var (role, item) in picks) { pr.Value = role; px.Value = item; m.ExecuteNonQuery(); }
        tx.Commit();
    }
    /// <summary>Dream group totals since a day: line-ups per kind, and picks per "kind:role" -> item -> count.</summary>
    public object DreamGroupStats(string since)
    {
        var teams = Query("SELECT kind, COUNT(*) FROM dg_teams WHERE day >= $s GROUP BY kind", r => (r.GetString(0), r.GetInt64(1)), ("$s", since)).ToDictionary(x => x.Item1, x => x.Item2);
        var picks = new Dictionary<string, Dictionary<string, long>>();
        foreach (var (k, item, n) in Query("SELECT kind || ':' || role, item, COUNT(*) FROM dg_picks WHERE day >= $s GROUP BY kind, role, item", r => (r.GetString(0), r.GetString(1), r.GetInt64(2)), ("$s", since)))
        {
            if (!picks.TryGetValue(k, out var d)) picks[k] = d = new();
            d[item] = n;
        }
        return new { since, teams, picks };
    }
    public void UpsertTrainee(string week, string pid, string name, string g, int lv, int members, int score, string voter) =>
        Exec("""
            INSERT INTO tr_week(week, pid, name, g, lv, members, score, voter, updated) VALUES($w,$p,$n,$g,$l,$m,$s,$v,$t)
            ON CONFLICT(week, pid) DO UPDATE SET name=excluded.name, g=excluded.g, lv=excluded.lv, members=excluded.members, score=MAX(score, excluded.score), voter=excluded.voter, updated=excluded.updated
            """, ("$w", week), ("$p", pid), ("$n", name), ("$g", g), ("$l", lv), ("$m", members), ("$s", score), ("$v", voter), ("$t", DateTime.UtcNow.ToString("o")));
    /// <summary>This week's place of one trainee (1 = best) among visible trainees, or null if it hasn't posted this week.</summary>
    public object? TraineeRank(string week, string pid)
    {
        var mine = Query("SELECT score, hidden FROM tr_week WHERE week=$w AND pid=$p", r => (r.GetInt64(0), r.GetInt64(1)), ("$w", week), ("$p", pid));
        if (mine.Count == 0) return null;
        var total = Query("SELECT COUNT(*) FROM tr_week WHERE week=$w AND hidden=0", r => r.GetInt64(0), ("$w", week))[0];
        var above = Query("SELECT COUNT(*) FROM tr_week WHERE week=$w AND hidden=0 AND score > $s", r => r.GetInt64(0), ("$w", week), ("$s", mine[0].Item1))[0];
        return new { rank = above + 1, total = Math.Max(total, above + 1) };
    }
    public object TraineeTop(string week, int n) =>
        Query("SELECT name, g, lv, members, score FROM tr_week WHERE week=$w AND hidden=0 ORDER BY score DESC, updated ASC LIMIT $n",
            r => new { n = r.GetString(0), g = r.GetString(1), lv = r.GetInt64(2), m = r.GetInt64(3), s = r.GetInt64(4) }, ("$w", week), ("$n", n));
    public object TraineeAdmin(string week) =>
        Query("SELECT rowid, name, lv, members, score, hidden, updated FROM tr_week WHERE week=$w ORDER BY score DESC LIMIT 200",
            r => new { row = r.GetInt64(0), name = r.GetString(1), lv = r.GetInt64(2), members = r.GetInt64(3), score = r.GetInt64(4), hidden = r.GetInt64(5) == 1, updated = r.GetString(6) }, ("$w", week));
    public void HideTrainee(long row) => Exec("UPDATE tr_week SET hidden=1 WHERE rowid=$r", ("$r", row));

    public void AddVote(string board, string item, string voter, string ip) =>
        Exec("INSERT OR IGNORE INTO votes(board, item, voter, ip, day) VALUES($b,$i,$v,$ip,$d)", ("$b", board), ("$i", item), ("$v", voter), ("$ip", ip), ("$d", Today()));

    public void AddReaction(string page, string kind, string voter) =>
        Exec("INSERT OR IGNORE INTO reactions(page, kind, voter, created_at) VALUES($p,$k,$v,$t)",
            ("$p", page), ("$k", kind), ("$v", voter), ("$t", DateTime.UtcNow.ToString("O")));

    public List<CommentOut> Comments(string page, string? uid = null) =>
        Query("SELECT id, name, text, created_at, pw_hash IS NOT NULL OR user_id IS NOT NULL, edited_at IS NOT NULL, user_id FROM comments WHERE page=$p AND hidden=0 ORDER BY created_at LIMIT 500",
            r => new CommentOut(r.GetInt64(0), r.GetString(1), r.GetString(2), When(r, 3), r.GetBoolean(4), r.GetBoolean(5),
                !r.IsDBNull(6), uid is not null && !r.IsDBNull(6) && r.GetString(6) == uid), ("$p", page));

    public bool IsOwner(long id, string? uid) => uid is not null &&
        Query("SELECT 1 FROM comments WHERE id=$id AND hidden=0 AND user_id=$u", r => 1, ("$id", id), ("$u", uid)).Count == 1;

    public long CommentsToday(string voter) =>
        Query("SELECT COUNT(*) FROM comments WHERE voter=$v AND created_at >= $since", r => r.GetInt64(0),
            ("$v", voter), ("$since", DateTime.UtcNow.AddDays(-1).ToString("O")))[0];

    public CommentOut AddComment(string page, string name, string text, string voter, string? pwHash, string? uid = null)
    {
        var now = DateTime.UtcNow;
        var id = Query("INSERT INTO comments(page, name, text, voter, created_at, pw_hash, user_id) VALUES($p,$n,$x,$v,$t,$h,$u) RETURNING id", r => r.GetInt64(0),
            ("$p", page), ("$n", name), ("$x", text), ("$v", voter), ("$t", now.ToString("O")), ("$h", (object?)pwHash ?? DBNull.Value), ("$u", (object?)uid ?? DBNull.Value))[0];
        return new CommentOut(id, name, text, now, pwHash is not null || uid is not null, false, uid is not null, uid is not null);
    }

    public bool CheckPassword(long id, string? password)
    {
        if (string.IsNullOrEmpty(password)) return false;
        var stored = Query("SELECT pw_hash FROM comments WHERE id=$id AND hidden=0 AND pw_hash IS NOT NULL", r => r.GetString(0), ("$id", id));
        return stored.Count == 1 && Passwords.Verify(password, stored[0]);
    }

    public void EditComment(long id, string text) =>
        Exec("UPDATE comments SET text=$x, edited_at=$t WHERE id=$id", ("$x", text), ("$t", DateTime.UtcNow.ToString("O")), ("$id", id));

    public void DeleteComment(long id) => Exec("DELETE FROM comments WHERE id=$id", ("$id", id));

    public List<PopularOut> Popular(int limit) => Query("""
        SELECT page, SUM(r) + 2 * SUM(c) AS score, SUM(r), SUM(c) FROM (
          SELECT page, COUNT(*) AS r, 0 AS c FROM reactions WHERE kind NOT LIKE 'vote-%' GROUP BY page
          UNION ALL
          SELECT page, 0, COUNT(*) FROM comments WHERE hidden=0 GROUP BY page)
        GROUP BY page ORDER BY score DESC LIMIT $l
        """, r => new PopularOut(r.GetString(0), r.GetInt64(1), r.GetInt64(2), r.GetInt64(3)), ("$l", limit));

    public List<string> Trending(int days) => Query("""
        SELECT path FROM hits WHERE day >= $s AND (path LIKE '/posts/%' OR path LIKE '/ko/posts/%' OR path LIKE '/title/%' OR path LIKE '/ko/title/%')
        GROUP BY path ORDER BY SUM(views) DESC LIMIT 60
        """, r => r.GetString(0), ("$s", DateTime.UtcNow.AddDays(-days).ToString("yyyy-MM-dd")));

    public List<AdminComment> RecentComments(int limit) =>
        Query("SELECT id, page, name, text, created_at, hidden FROM comments ORDER BY id DESC LIMIT $l",
            r => new AdminComment(r.GetInt64(0), r.GetString(1), r.GetString(2), r.GetString(3), When(r, 4), r.GetInt64(5) == 1), ("$l", limit));

    // One visitor code with more page views than this in a day is almost certainly a script or crawler with a browser user agent.
    public const int HeavyVisitorCap = 60;

    public void AddHit(string day, string path, string? refHost, string visitor)
    {
        var now = DateTime.UtcNow;
        Exec("INSERT INTO visitors(day, visitor, views, first_min) VALUES($d,$v,1,$m) ON CONFLICT(day, visitor) DO UPDATE SET views = views + 1",
            ("$d", day), ("$v", visitor), ("$m", now.Hour * 60 + now.Minute));
        var seen = Query("SELECT views FROM visitors WHERE day=$d AND visitor=$v", r => r.GetInt64(0), ("$d", day), ("$v", visitor)).FirstOrDefault();
        if (seen > HeavyVisitorCap)
        {
            Exec("INSERT INTO daily(day, visitors, dropped) VALUES($d, 0, 1) ON CONFLICT(day) DO UPDATE SET dropped = dropped + 1", ("$d", day));
            // The moment a visitor passes the cap, take them out of today's visitor count.
            if (seen == HeavyVisitorCap + 1)
                Exec("UPDATE daily SET visitors = (SELECT COUNT(*) FROM visitors WHERE day=$d AND views <= $cap) WHERE day=$d", ("$d", day), ("$cap", HeavyVisitorCap));
            return;
        }
        Exec("INSERT INTO hits(day, path, ref, views) VALUES($d,$p,$r,1) ON CONFLICT(day, path, ref) DO UPDATE SET views = views + 1",
            ("$d", day), ("$p", path), ("$r", refHost ?? ""));
        // Visitor codes are only needed for today's unique count; older ones are dropped.
        Exec("DELETE FROM visitors WHERE day < $old", ("$old", DateTime.UtcNow.AddDays(-2).ToString("yyyy-MM-dd")));
        // Heavy visitors (more than the cap) are not people, so they don't count as visitors either.
        Exec("INSERT INTO daily(day, visitors) VALUES($d, (SELECT COUNT(*) FROM visitors WHERE day=$d AND views <= $cap)) ON CONFLICT(day) DO UPDATE SET visitors = excluded.visitors",
            ("$d", day), ("$cap", HeavyVisitorCap));
    }

    public void AddBot(string day) =>
        Exec("INSERT INTO daily(day, visitors, bots) VALUES($d, 0, 1) ON CONFLICT(day) DO UPDATE SET bots = bots + 1", ("$d", day));

    public void AddOut(string day, string path, string host, string box) =>
        Exec("INSERT INTO outclicks(day, path, host, box, clicks) VALUES($d,$p,$h,$b,1) ON CONFLICT(day, path, host, box) DO UPDATE SET clicks = clicks + 1",
            ("$d", day), ("$p", path), ("$h", host), ("$b", box));

    public void AddTz(string day, string tz) =>
        Exec("INSERT INTO tzs(day, tz, views) VALUES($d,$t,1) ON CONFLICT(day, tz) DO UPDATE SET views = views + 1", ("$d", day), ("$t", tz));

    // Owner's home counter: today so far vs. yesterday by the same time of day, plus new visitors per hour (UTC) for both days.
    // Uses the visitor codes kept for two days.
    public object NowStats()
    {
        var utc = DateTime.UtcNow;
        string d0 = utc.ToString("yyyy-MM-dd"), d1 = utc.AddDays(-1).ToString("yyyy-MM-dd");
        var min = utc.Hour * 60 + utc.Minute;
        long Scalar(string sql, params (string, object)[] ps) => Query(sql, r => r.IsDBNull(0) ? 0 : r.GetInt64(0), ps).FirstOrDefault();
        var todayVisitors = Scalar("SELECT visitors FROM daily WHERE day=$d", ("$d", d0));
        var todayViews = Scalar("SELECT SUM(views) FROM hits WHERE day=$d", ("$d", d0));
        var yesterdayVisitors = Scalar("SELECT visitors FROM daily WHERE day=$d", ("$d", d1));
        var yesterdayViews = Scalar("SELECT SUM(views) FROM hits WHERE day=$d", ("$d", d1));
        // Visitors without a first-view time came before first_min existed (the morning the column was added),
        // so they all arrived before the earliest timed visitor that day: count them from that point on.
        // Before that point we can't tell, so "by now" stays null.
        var yUntimed = Scalar("SELECT COUNT(*) FROM visitors WHERE day=$d AND first_min IS NULL AND views <= $cap", ("$d", d1), ("$cap", HeavyVisitorCap));
        var yFirstTimed = Query("SELECT MIN(first_min) FROM visitors WHERE day=$d AND first_min IS NOT NULL", r => r.IsDBNull(0) ? (long?)null : r.GetInt64(0), ("$d", d1)).FirstOrDefault();
        long? yesterdayByNow = yUntimed > 0 && (yFirstTimed is null || min < yFirstTimed) ? null
            : yUntimed + Scalar("SELECT COUNT(*) FROM visitors WHERE day=$d AND views <= $cap AND first_min <= $m", ("$d", d1), ("$cap", HeavyVisitorCap), ("$m", min));
        var today = new long[24]; var yesterday = new long[24];
        foreach (var (day, h, n) in Query("SELECT day, first_min / 60, COUNT(*) FROM visitors WHERE day IN ($a,$b) AND views <= $cap AND first_min IS NOT NULL GROUP BY day, first_min / 60",
            r => (r.GetString(0), r.GetInt32(1), r.GetInt64(2)), ("$a", d0), ("$b", d1), ("$cap", HeavyVisitorCap)))
            if (h is >= 0 and < 24) (day == d0 ? today : yesterday)[h] = n;
        // Untimed visitors go in the hour before the first timed one, so the cumulative line is right from then on.
        if (yUntimed > 0 && yFirstTimed is long ft) yesterday[Math.Max(0, (int)(ft / 60) - 1)] += yUntimed;
        return new { now = utc, minute = min, todayVisitors, todayViews, yesterdayVisitors, yesterdayViews, yesterdayByNow, hours = new { today, yesterday, yesterdayComplete = yUntimed == 0 } };
    }

    public object Stats(int days)
    {
        // "days" includes today: days=7 means today and the 6 days before it.
        var since = DateTime.UtcNow.AddDays(-(days - 1)).ToString("yyyy-MM-dd");
        var prevSince = DateTime.UtcNow.AddDays(-(2 * days - 1)).ToString("yyyy-MM-dd");
        var daily = Query("""
            SELECT h.day, SUM(h.views), COALESCE((SELECT visitors FROM daily d WHERE d.day = h.day), 0)
            FROM hits h WHERE h.day >= $s GROUP BY h.day ORDER BY h.day DESC
            """,
            r => new { day = r.GetString(0), views = r.GetInt64(1), visitors = r.GetInt64(2) }, ("$s", since));
        var pages = Query("SELECT path, SUM(views) v FROM hits WHERE day >= $s GROUP BY path ORDER BY v DESC LIMIT 30",
            r => new { path = r.GetString(0), views = r.GetInt64(1) }, ("$s", since));
        var refs = Query("SELECT ref, SUM(views) v FROM hits WHERE day >= $s AND ref NOT IN ('', 'internal') GROUP BY ref ORDER BY v DESC LIMIT 40",
            r => new { source = r.GetString(0), views = r.GetInt64(1) }, ("$s", since));
        long Scalar(string sql, params (string, object)[] ps) => Query(sql, r => r.IsDBNull(0) ? 0 : r.GetInt64(0), ps).FirstOrDefault();
        var direct = Scalar("SELECT SUM(views) FROM hits WHERE day >= $s AND ref = ''", ("$s", since));
        var internalViews = Scalar("SELECT SUM(views) FROM hits WHERE day >= $s AND ref = 'internal'", ("$s", since));
        var prev = Query("""
            SELECT COALESCE(SUM(views), 0), COALESCE((SELECT SUM(visitors) FROM daily WHERE day >= $p AND day < $s), 0)
            FROM hits WHERE day >= $p AND day < $s
            """, r => new { views = r.GetInt64(0), visitors = r.GetInt64(1) }, ("$p", prevSince), ("$s", since)).First();
        var ko = Scalar("SELECT SUM(views) FROM hits WHERE day >= $s AND (path = '/ko' OR path LIKE '/ko/%')", ("$s", since));
        // For the admin "direction" views: sources per day, landing pages per source, and last period's numbers to compare with.
        var sourcesDaily = Query("SELECT day, ref, SUM(views) FROM hits WHERE day >= $s AND ref <> 'internal' GROUP BY day, ref",
            r => new { day = r.GetString(0), source = r.GetString(1), views = r.GetInt64(2) }, ("$s", since));
        var prevSources = Query("SELECT ref, SUM(views) FROM hits WHERE day >= $p AND day < $s AND ref <> 'internal' GROUP BY ref",
            r => new { source = r.GetString(0), views = r.GetInt64(1) }, ("$p", prevSince), ("$s", since));
        var landings = Query("SELECT path, ref, SUM(views) v FROM hits WHERE day >= $s AND ref <> 'internal' GROUP BY path, ref ORDER BY v DESC LIMIT 400",
            r => new { path = r.GetString(0), source = r.GetString(1), views = r.GetInt64(2) }, ("$s", since));
        var prevPages = Query("SELECT path, SUM(views) v FROM hits WHERE day >= $p AND day < $s GROUP BY path ORDER BY v DESC LIMIT 300",
            r => new { path = r.GetString(0), views = r.GetInt64(1) }, ("$p", prevSince), ("$s", since));
        // Today's (and yesterday's) visitors by how many pages they viewed; heavy ones are capped as likely bots.
        var depth = Query("""
            SELECT day, CASE WHEN views <= 1 THEN '1' WHEN views <= 3 THEN '2-3' WHEN views <= 10 THEN '4-10' WHEN views <= 60 THEN '11-60' ELSE '60+' END b, COUNT(*), SUM(views)
            FROM visitors WHERE day >= $y GROUP BY day, b
            """, r => new { day = r.GetString(0), bucket = r.GetString(1), visitors = r.GetInt64(2), views = r.GetInt64(3) }, ("$y", DateTime.UtcNow.AddDays(-1).ToString("yyyy-MM-dd")));
        var dropped = Scalar("SELECT SUM(dropped) FROM daily WHERE day >= $s", ("$s", since));
        var bots = Scalar("SELECT SUM(bots) FROM daily WHERE day >= $s", ("$s", since));
        // Affiliate clicks: per day, per program (link host), per page and per box.
        var outDaily = Query("SELECT day, SUM(clicks) FROM outclicks WHERE day >= $s GROUP BY day", r => new { day = r.GetString(0), clicks = r.GetInt64(1) }, ("$s", since));
        var outHosts = Query("SELECT host, SUM(clicks) c FROM outclicks WHERE day >= $s GROUP BY host ORDER BY c DESC LIMIT 20", r => new { host = r.GetString(0), clicks = r.GetInt64(1) }, ("$s", since));
        var outPages = Query("SELECT path, SUM(clicks) c FROM outclicks WHERE day >= $s GROUP BY path ORDER BY c DESC LIMIT 30", r => new { path = r.GetString(0), clicks = r.GetInt64(1) }, ("$s", since));
        var outBoxes = Query("SELECT box, SUM(clicks) c FROM outclicks WHERE day >= $s GROUP BY box ORDER BY c DESC", r => new { box = r.GetString(0), clicks = r.GetInt64(1) }, ("$s", since));
        var outPrev = Scalar("SELECT SUM(clicks) FROM outclicks WHERE day >= $p AND day < $s", ("$p", prevSince), ("$s", since));
        var timezones = Query("SELECT tz, SUM(views) v FROM tzs WHERE day >= $s GROUP BY tz ORDER BY v DESC LIMIT 40", r => new { tz = r.GetString(0), views = r.GetInt64(1) }, ("$s", since));
        // Views per site language (URL prefix); English has no prefix.
        var langViews = Query("""
            SELECT CASE WHEN path GLOB '/[a-z][a-z]/*' OR path GLOB '/[a-z][a-z]' THEN substr(path, 2, 2) ELSE 'en' END l, SUM(views)
            FROM hits WHERE day >= $s GROUP BY l
            """, r => new { lang = r.GetString(0), views = r.GetInt64(1) }, ("$s", since));
        return new { days, daily, pages, referrers = refs, direct, internalViews, previous = prev, langs = new { ko }, sourcesDaily, prevSources, landings, prevPages, depth, dropped, bots, cap = HeavyVisitorCap, outDaily, outHosts, outPages, outBoxes, outPrev, timezones, langViews };
    }

    public void SetHidden(long id, bool hidden) => Exec("UPDATE comments SET hidden=$h WHERE id=$id", ("$h", hidden ? 1 : 0), ("$id", id));
}
