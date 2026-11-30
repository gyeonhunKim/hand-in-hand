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
var lastComment = new ConcurrentDictionary<string, DateTime>();

string Voter(HttpContext http)
{
    var raw = $"{salt}|{http.Connection.RemoteIpAddress}|{http.Request.Headers.UserAgent}";
    return Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(raw)))[..32];
}

bool IsAdmin(HttpRequest req) =>
    !string.IsNullOrEmpty(adminToken) &&
    CryptographicOperations.FixedTimeEquals(Encoding.UTF8.GetBytes(req.Headers["X-Admin-Token"].ToString()), Encoding.UTF8.GetBytes(adminToken));

app.MapGet("/api/health", () => Results.Ok(new { ok = true }));

// Everything shown under a post or review: reaction counts + visible comments.
app.MapGet("/api/engagement", (string page) =>
    Rules.ValidPage(page) is not { } p ? Results.BadRequest() :
    Results.Ok(new { reactions = db.ReactionCounts(p), comments = db.Comments(p) }));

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

    lastComment[voter] = DateTime.UtcNow;
    return Results.Ok(db.AddComment(p, name, text, voter));
});

// Most loved pages (reactions + comments), for the "popular" box on the home page.
app.MapGet("/api/popular", (int? limit) => Results.Ok(db.Popular(Math.Clamp(limit ?? 6, 1, 20))));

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

app.Run();

record ReactionIn(string Page, string Kind);
record CommentIn(string Page, string? Name, string? Text, string? Website);
record CommentOut(long Id, string Name, string Text, DateTime CreatedAt);
record AdminComment(long Id, string Page, string Name, string Text, DateTime CreatedAt, bool Hidden);
record PopularOut(string Page, long Score, long Reactions, long Comments);

static class Rules
{
    public static readonly HashSet<string> Kinds = ["heart", "laugh", "useful"];
    static readonly Regex PagePattern = new(@"^/(ko/)?(posts|title)/[a-z0-9-]{1,80}/$", RegexOptions.Compiled);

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

    public Dictionary<string, long> ReactionCounts(string page)
    {
        var counts = Rules.Kinds.ToDictionary(k => k, _ => 0L);
        foreach (var (kind, n) in Query("SELECT kind, COUNT(*) FROM reactions WHERE page=$p GROUP BY kind", r => (r.GetString(0), r.GetInt64(1)), ("$p", page)))
            counts[kind] = n;
        return counts;
    }

    public void AddReaction(string page, string kind, string voter) =>
        Exec("INSERT OR IGNORE INTO reactions(page, kind, voter, created_at) VALUES($p,$k,$v,$t)",
            ("$p", page), ("$k", kind), ("$v", voter), ("$t", DateTime.UtcNow.ToString("O")));

    public List<CommentOut> Comments(string page) =>
        Query("SELECT id, name, text, created_at FROM comments WHERE page=$p AND hidden=0 ORDER BY created_at LIMIT 500",
            r => new CommentOut(r.GetInt64(0), r.GetString(1), r.GetString(2), When(r, 3)), ("$p", page));

    public long CommentsToday(string voter) =>
        Query("SELECT COUNT(*) FROM comments WHERE voter=$v AND created_at >= $since", r => r.GetInt64(0),
            ("$v", voter), ("$since", DateTime.UtcNow.AddDays(-1).ToString("O")))[0];

    public CommentOut AddComment(string page, string name, string text, string voter)
    {
        var now = DateTime.UtcNow;
        var id = Query("INSERT INTO comments(page, name, text, voter, created_at) VALUES($p,$n,$x,$v,$t) RETURNING id", r => r.GetInt64(0),
            ("$p", page), ("$n", name), ("$x", text), ("$v", voter), ("$t", now.ToString("O")))[0];
        return new CommentOut(id, name, text, now);
    }

    public List<PopularOut> Popular(int limit) => Query("""
        SELECT page, SUM(r) + 2 * SUM(c) AS score, SUM(r), SUM(c) FROM (
          SELECT page, COUNT(*) AS r, 0 AS c FROM reactions GROUP BY page
          UNION ALL
          SELECT page, 0, COUNT(*) FROM comments WHERE hidden=0 GROUP BY page)
        GROUP BY page ORDER BY score DESC LIMIT $l
        """, r => new PopularOut(r.GetString(0), r.GetInt64(1), r.GetInt64(2), r.GetInt64(3)), ("$l", limit));

    public List<AdminComment> RecentComments(int limit) =>
        Query("SELECT id, page, name, text, created_at, hidden FROM comments ORDER BY id DESC LIMIT $l",
            r => new AdminComment(r.GetInt64(0), r.GetString(1), r.GetString(2), r.GetString(3), When(r, 4), r.GetInt64(5) == 1), ("$l", limit));

    public void SetHidden(long id, bool hidden) => Exec("UPDATE comments SET hidden=$h WHERE id=$id", ("$h", hidden ? 1 : 0), ("$id", id));
}
