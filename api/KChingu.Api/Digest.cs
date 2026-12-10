// Weekly "My groups' news" email.
// Who gets it: signed-in readers who ticked "Email me my groups' news" on /me/ (Google-verified address = confirmed opt-in)
// on or after DigestSince (older opt-ins agreed to "1–2 emails a month", so they are not mailed this digest).
// What: headlines + official videos of the groups in their favourites (`fav` in their synced data), last 7 days,
// read from the static site's /data/group-news.json (built from news feeds; no AI, no API cost). No news = no email.
// When: Monday from DigestHourUtc (default 07 UTC), at most once per week per person; also Tuesday if the server was down.
// Off unless DigestOn=true AND SMTP is configured. Every email has a one-click unsubscribe link + List-Unsubscribe headers.

using System.Net;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.Data.Sqlite;

sealed class Digest
{
    readonly string cs; readonly string salt; readonly string siteUrl;
    readonly Mailer mailer; readonly IConfiguration cfg; readonly ILogger log;
    static readonly HttpClient Http = new() { Timeout = TimeSpan.FromSeconds(30) };
    readonly SemaphoreSlim gate = new(1, 1);
    readonly Dictionary<string, int> fails = new();
    public DateTime? LastRun { get; private set; }
    public string LastResult { get; private set; } = "";

    public Digest(string dbPath, string salt, string siteUrl, Mailer mailer, IConfiguration cfg, ILogger log)
    {
        this.salt = salt; this.siteUrl = siteUrl.TrimEnd('/'); this.mailer = mailer; this.cfg = cfg; this.log = log;
        cs = new SqliteConnectionStringBuilder { DataSource = dbPath }.ToString();
        var cols = new HashSet<string>();
        using (var c = Open()) { using var cmd = c.CreateCommand(); cmd.CommandText = "PRAGMA table_info(users)"; using var r = cmd.ExecuteReader(); while (r.Read()) cols.Add(r.GetString(1)); }
        if (!cols.Contains("digest_at")) Exec("ALTER TABLE users ADD COLUMN digest_at TEXT");
    }

    SqliteConnection Open() { var c = new SqliteConnection(cs); c.Open(); return c; }
    void Exec(string sql, params (string, object?)[] args)
    {
        using var c = Open(); using var cmd = c.CreateCommand(); cmd.CommandText = sql;
        foreach (var (k, v) in args) cmd.Parameters.AddWithValue(k, v ?? DBNull.Value);
        cmd.ExecuteNonQuery();
    }

    public bool On => cfg["DigestOn"] == "true" && mailer.Enabled;
    public string Since => cfg["DigestSince"] ?? "2026-12-10";
    int HourUtc => int.TryParse(cfg["DigestHourUtc"], out var h) ? h : 7;
    int MaxPerRun => int.TryParse(cfg["DigestMaxPerRun"], out var m) ? m : 250; // Brevo free plan: 300 emails a day

    // Unsubscribe links carry the (already hashed) account id and an HMAC, so they work without signing in and can't be guessed.
    public string Sig(string uid) => Convert.ToHexString(HMACSHA256.HashData(Encoding.UTF8.GetBytes(salt), Encoding.UTF8.GetBytes("unsub|" + uid)))[..32].ToLowerInvariant();
    public bool CheckSig(string? uid, string? sig) =>
        !string.IsNullOrEmpty(uid) && uid.Length <= 64 && sig is { Length: 32 } &&
        CryptographicOperations.FixedTimeEquals(Encoding.ASCII.GetBytes(Sig(uid)), Encoding.ASCII.GetBytes(sig.ToLowerInvariant()));
    public string UnsubUrl(string uid) => $"{siteUrl}/api/news/unsubscribe?u={Uri.EscapeDataString(uid)}&s={Sig(uid)}";

    static DateTime WeekStart(DateTime now) => now.Date.AddDays(-(((int)now.DayOfWeek + 6) % 7)); // Monday 00:00 UTC

    public void Start(CancellationToken stop) => _ = Task.Run(async () =>
    {
        using var timer = new PeriodicTimer(TimeSpan.FromMinutes(20));
        do
        {
            try
            {
                var now = DateTime.UtcNow; var ws = WeekStart(now);
                if (On && now >= ws.AddHours(HourUtc) && now < ws.AddDays(2)) await Run();
            }
            catch (Exception e) { log.LogError(e, "Digest run failed"); }
        } while (await timer.WaitForNextTickAsync(stop));
    }, stop);

    record Row(string Id, string Email, string Lang, string[] Fav);

    List<Row> Recipients(string? onlyUid, string week)
    {
        using var c = Open(); using var cmd = c.CreateCommand();
        if (onlyUid is not null)
        {
            cmd.CommandText = "SELECT id, email, lang, data FROM users WHERE id = $u AND email IS NOT NULL";
            cmd.Parameters.AddWithValue("$u", onlyUid);
        }
        else
        {
            cmd.CommandText = "SELECT id, email, lang, data FROM users WHERE email IS NOT NULL AND news_at >= $s AND (digest_at IS NULL OR digest_at < $w) ORDER BY news_at";
            cmd.Parameters.AddWithValue("$s", Since); cmd.Parameters.AddWithValue("$w", week);
        }
        using var r = cmd.ExecuteReader(); var list = new List<Row>();
        while (r.Read())
        {
            var fav = Array.Empty<string>();
            try
            {
                using var d = JsonDocument.Parse(r.GetString(3));
                if (d.RootElement.TryGetProperty("fav", out var f) && f.ValueKind == JsonValueKind.Array)
                    fav = f.EnumerateArray().Where(x => x.ValueKind == JsonValueKind.String).Select(x => x.GetString()!).Take(20).ToArray();
            }
            catch (JsonException) { }
            list.Add(new Row(r.GetString(0), r.GetString(1), r.IsDBNull(2) ? "en" : r.GetString(2), fav));
        }
        return list;
    }

    public int Eligible()
    {
        using var c = Open(); using var cmd = c.CreateCommand();
        cmd.CommandText = "SELECT count(*) FROM users WHERE email IS NOT NULL AND news_at >= $s"; cmd.Parameters.AddWithValue("$s", Since);
        return Convert.ToInt32(cmd.ExecuteScalar());
    }

    async Task<JsonDocument?> LoadFeed()
    {
        try { return JsonDocument.Parse(await Http.GetStringAsync($"{siteUrl}/data/group-news.json")); }
        catch (Exception e) { log.LogWarning(e, "Digest: group-news.json not available"); return null; }
    }

    /// Sends this week's digest to everyone due (or only to `onlyUid`, for the admin test; that ignores the week mark).
    public async Task<(int Sent, int Empty, int Failed)> Run(string? onlyUid = null)
    {
        if (!await gate.WaitAsync(0)) return (0, 0, 0);
        try
        {
            using var feed = await LoadFeed();
            if (feed is null) { LastResult = "feed unavailable"; return (0, 0, 0); }
            var ws = WeekStart(DateTime.UtcNow); var week = ws.ToString("o");
            if (onlyUid is null) foreach (var k in fails.Keys.Where(k => !k.EndsWith(week)).ToList()) fails.Remove(k);
            int sent = 0, empty = 0, failed = 0;
            foreach (var r in Recipients(onlyUid, week))
            {
                if (onlyUid is null && (sent >= MaxPerRun || fails.GetValueOrDefault(r.Id + week) >= 3)) continue;
                var (html, count) = Render(r, feed.RootElement);
                if (count == 0)
                {
                    if (onlyUid is null) Mark(r.Id);
                    empty++; continue;
                }
                var ko = r.Lang == "ko";
                var subject = ko ? $"💜 이번 주 내 최애 소식 {count}건 | KChingu" : $"💜 Your groups this week: {count} new | KChingu";
                var headers = new Dictionary<string, string>
                {
                    ["List-Unsubscribe"] = $"<{UnsubUrl(r.Id)}>",
                    ["List-Unsubscribe-Post"] = "List-Unsubscribe=One-Click",
                };
                if (await mailer.SendHtml(r.Email, subject, html, headers)) { if (onlyUid is null) Mark(r.Id); sent++; }
                else { failed++; fails[r.Id + week] = fails.GetValueOrDefault(r.Id + week) + 1; }
                await Task.Delay(TimeSpan.FromSeconds(1));
            }
            LastRun = DateTime.UtcNow; LastResult = $"sent {sent}, nothing new {empty}, failed {failed}";
            if (sent + failed > 0) log.LogInformation("Digest: {Result}", LastResult);
            return (sent, empty, failed);
        }
        finally { gate.Release(); }
    }

    void Mark(string uid) => Exec("UPDATE users SET digest_at = $t WHERE id = $u", ("$t", DateTime.UtcNow.ToString("o")), ("$u", uid));

    (string Html, int Count) Render(Row r, JsonElement feed)
    {
        var ko = r.Lang == "ko"; var since = DateTime.UtcNow.AddDays(-7);
        string H(string s) => WebUtility.HtmlEncode(s);
        var sb = new StringBuilder(); var count = 0;
        if (!feed.TryGetProperty("groups", out var groups)) return ("", 0);
        foreach (var id in r.Fav)
        {
            if (!groups.TryGetProperty(id, out var g) || !g.TryGetProperty("items", out var items)) continue;
            var rows = new List<string>();
            foreach (var i in items.EnumerateArray())
            {
                string S(string k) => i.TryGetProperty(k, out var v) && v.ValueKind == JsonValueKind.String ? v.GetString()! : "";
                if (!DateTime.TryParse(S("d"), null, System.Globalization.DateTimeStyles.AdjustToUniversal, out var d) || d < since) continue;
                var video = S("k") == "v";
                if (!ko && S("l") != "en" && !video) continue;
                var url = S("u");
                if (!url.StartsWith("https://")) continue;
                var day = d.AddHours(9).ToString(ko ? "M월 d일" : "d MMM", System.Globalization.CultureInfo.InvariantCulture);
                rows.Add($"""<li style="margin:0 0 10px"><a href="{H(url)}" style="color:#1c1a1f;font-weight:600;text-decoration:none">{H(S("t"))}</a><br><span style="color:#68626c;font-size:12px">{(video ? (ko ? "▶ 영상 · " : "▶ Video · ") : "")}{H(S("s"))} · {H(day)}</span></li>""");
                if (rows.Count >= 6) break;
            }
            if (rows.Count == 0) continue;
            count += rows.Count;
            var name = ko && g.TryGetProperty("ko", out var kn) ? kn.GetString() : g.TryGetProperty("name", out var n) ? n.GetString() : id;
            var hub = $"{siteUrl}{(ko ? "/ko" : "")}/artist/{Uri.EscapeDataString(id)}/?utm_source=digest&utm_medium=email";
            sb.Append($"""<h2 style="font-size:17px;margin:22px 0 8px">{H(name ?? id)}</h2><ul style="padding-left:18px;margin:0">{string.Join("", rows)}</ul><p style="margin:4px 0 0;font-size:13px"><a href="{hub}" style="color:#c8243f">{(ko ? "KChingu에서 더 보기 →" : "More on KChingu →")}</a></p>""");
        }
        if (count == 0) return ("", 0);
        var me = $"{siteUrl}{(ko ? "/ko" : "")}/me/?utm_source=digest&utm_medium=email";
        var html = $"""
            <div style="font-family:-apple-system,'Apple SD Gothic Neo','Noto Sans KR',sans-serif;max-width:560px;line-height:1.5;color:#1c1a1f">
            <p style="font-size:20px;font-weight:800;margin:0 0 4px"><span style="background:#c8243f;color:#fff;border-radius:6px;padding:0 7px">K</span>Chingu</p>
            <p style="margin:0 0 6px;font-weight:700">{(ko ? "💜 이번 주 내 최애 소식" : "💜 Your groups this week")}</p>
            <p style="margin:0;color:#68626c;font-size:13px">{(ko ? "제목을 누르면 원문 기사나 공식 영상으로 가요." : "Tap a headline to read the original article or watch the official video.")}</p>
            {sb}
            <hr style="border:0;border-top:1px solid #e6e1dc;margin:26px 0 12px">
            <p style="color:#888;font-size:12px;margin:0">
            {(ko ? "KChingu 내 최애에서 이메일 소식을 켜셔서 보내 드려요. 그룹은 " : "You get this because you turned on email news in My KChingu. Change your groups at ")}<a href="{me}" style="color:#888">{(ko ? "내 KChingu" : "My KChingu")}</a>{(ko ? "에서 바꿀 수 있어요." : ".")}
            <br><a href="{UnsubUrl(r.Id)}" style="color:#888">{(ko ? "수신 거부 (한 번에 해지)" : "Unsubscribe (one click)")}</a> · <a href="{siteUrl}/privacy/" style="color:#888">{(ko ? "개인정보 처리방침" : "Privacy")}</a> · kchingu.net
            </p></div>
            """;
        return (html, count);
    }
}

static class DigestEndpoints
{
    public static void MapDigest(this WebApplication app, Digest digest, AccountStore accounts, Func<HttpRequest, bool> isAdmin)
    {
        static IResult Page(string title, string body) => Results.Content($"""
            <!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>{title}</title></head>
            <body style="font-family:-apple-system,'Apple SD Gothic Neo',sans-serif;max-width:480px;margin:60px auto;padding:0 20px;line-height:1.6;color:#1c1a1f">{body}</body></html>
            """, "text/html; charset=utf-8");

        // The link in the email opens a confirm page (so mail scanners that follow links don't unsubscribe anyone)...
        app.MapGet("/api/news/unsubscribe", (string? u, string? s) =>
        {
            if (!digest.CheckSig(u, s)) return Page("KChingu", "<p>This link is not valid. You can turn emails off in My KChingu.<br>링크가 올바르지 않아요. 내 KChingu에서 이메일을 끌 수 있어요.</p>");
            var action = $"/api/news/unsubscribe?u={Uri.EscapeDataString(u!)}&s={s}";
            return Page("Unsubscribe · KChingu", $"""
                <p><b>Stop KChingu emails? / KChingu 이메일을 그만 받을까요?</b></p>
                <form method="post" action="{WebUtility.HtmlEncode(action)}"><button type="submit" style="font-size:16px;padding:10px 18px;border-radius:10px;border:0;background:#c8243f;color:#fff;font-weight:700;cursor:pointer">Unsubscribe / 수신 거부</button></form>
                """);
        });
        // ...and one-click unsubscribe (RFC 8058: mail apps POST here directly) does it at once.
        app.MapPost("/api/news/unsubscribe", (string? u, string? s) =>
        {
            if (!digest.CheckSig(u, s)) return Page("KChingu", "<p>This link is not valid. / 링크가 올바르지 않아요.</p>");
            accounts.SetNews(u!, null, null);
            return Page("Unsubscribed · KChingu", "<p><b>Done. You won't get KChingu emails any more.</b><br>해지했어요. 더 이상 KChingu 이메일을 보내지 않아요.</p><p><a href=\"/\">kchingu.net</a></p>");
        });

        app.MapGet("/api/admin/digest", (HttpRequest req) => !isAdmin(req) ? Results.Unauthorized() : Results.Ok(new
        {
            on = digest.On, since = digest.Since, eligible = digest.Eligible(), lastRun = digest.LastRun, lastResult = digest.LastResult,
        }));
        // Test: send this week's digest to the signed-in admin's own address (needs email news turned on for that account).
        app.MapPost("/api/admin/digest/test", async (HttpRequest req) =>
        {
            if (!isAdmin(req)) return Results.Unauthorized();
            if (accounts.UserFor(req) is not { } uid) return Results.BadRequest(new { error = "signin" });
            var (sent, empty, failed) = await digest.Run(uid);
            return Results.Ok(new { sent, empty, failed });
        });
    }
}
