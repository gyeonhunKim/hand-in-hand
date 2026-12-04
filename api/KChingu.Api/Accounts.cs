// Accounts ("My KChingu"): sign in with Google to sync saved posts, the trip cart and Korean progress across devices.
//
// Privacy by design (GDPR data minimisation):
// - We store only a one-way hash of the Google account id, a first name for the greeting, and the user's own saved data.
//   No photo, no password. The email address is stored ONLY if the user ticks "email me news" (separate, revocable consent,
//   with the time of consent); unticking deletes it.
// - Sessions are random tokens sent in the Authorization header (no cookies). Only their SHA-256 hash is stored.
// - Users can download (GET /api/me/export) or delete everything (DELETE /api/me) at any time.
// - Accounts unused for 24 months are deleted automatically.
// The Google ID token is checked with Google's tokeninfo endpoint; only the public OAuth client id is needed (no secret).

using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Microsoft.Data.Sqlite;

record GoogleLoginIn(string? Credential);
record MeDataIn(JsonElement Data);
record NickIn(string? Name);
record NewsIn(bool On, string? Credential);
record GoogleUser(string Sub, string Name, string Email, bool EmailVerified);

sealed class AccountStore
{
    readonly string cs;
    readonly string salt;
    static readonly HttpClient Http = new() { Timeout = TimeSpan.FromSeconds(10) };
    public const int MaxDataBytes = 64 * 1024;

    public AccountStore(string path, string salt)
    {
        this.salt = salt;
        cs = new SqliteConnectionStringBuilder { DataSource = path }.ToString();
        Exec("""
            CREATE TABLE IF NOT EXISTS users (
              id TEXT PRIMARY KEY, name TEXT NOT NULL, data TEXT NOT NULL DEFAULT '{}',
              created_at TEXT NOT NULL, seen_at TEXT NOT NULL);
            CREATE TABLE IF NOT EXISTS sessions (
              token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, created_at TEXT NOT NULL);
            CREATE INDEX IF NOT EXISTS ix_sessions_user ON sessions(user_id);
            """);
        // Newsletter opt-in (added later): email only with consent.
        var cols = new HashSet<string>();
        using (var c = Open()) { using var cmd = c.CreateCommand(); cmd.CommandText = "PRAGMA table_info(users)"; using var r = cmd.ExecuteReader(); while (r.Read()) cols.Add(r.GetString(1)); }
        if (!cols.Contains("email")) Exec("ALTER TABLE users ADD COLUMN email TEXT; ALTER TABLE users ADD COLUMN news_at TEXT; ALTER TABLE users ADD COLUMN lang TEXT");
        // Site admin flag: set at sign-in when the verified Google email is in the server's AdminEmails setting (the email itself is not stored).
        if (!cols.Contains("admin")) Exec("ALTER TABLE users ADD COLUMN admin INTEGER NOT NULL DEFAULT 0");
        // Nicknames instead of Google names: every account gets a random nickname and may change it once.
        // One-time migration: replace the Google first names stored before, also on their comments.
        if (!cols.Contains("nick_changes"))
        {
            Exec("ALTER TABLE users ADD COLUMN nick_changes INTEGER NOT NULL DEFAULT 0");
            var ids = new List<string>();
            using (var c = Open()) { using var cmd = c.CreateCommand(); cmd.CommandText = "SELECT id FROM users"; using var r = cmd.ExecuteReader(); while (r.Read()) ids.Add(r.GetString(0)); }
            foreach (var id in ids) SetName(id, RandomNick());
        }
        // Housekeeping: old sessions (90 days) and idle accounts (24 months).
        Exec("DELETE FROM sessions WHERE created_at < $t", ("$t", DateTime.UtcNow.AddDays(-90).ToString("o")));
        var idle = DateTime.UtcNow.AddMonths(-24).ToString("o");
        Exec("DELETE FROM sessions WHERE user_id IN (SELECT id FROM users WHERE seen_at < $t); DELETE FROM users WHERE seen_at < $t", ("$t", idle));
    }

    SqliteConnection Open() { var c = new SqliteConnection(cs); c.Open(); return c; }
    void Exec(string sql, params (string, object?)[] args)
    {
        using var c = Open(); using var cmd = c.CreateCommand(); cmd.CommandText = sql;
        foreach (var (k, v) in args) cmd.Parameters.AddWithValue(k, v ?? DBNull.Value);
        cmd.ExecuteNonQuery();
    }
    T? Scalar<T>(string sql, params (string, object?)[] args)
    {
        using var c = Open(); using var cmd = c.CreateCommand(); cmd.CommandText = sql;
        foreach (var (k, v) in args) cmd.Parameters.AddWithValue(k, v ?? DBNull.Value);
        var o = cmd.ExecuteScalar(); return o is null or DBNull ? default : (T)o;
    }

    static string Sha(string s) => Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(s)));

    /// Checks a Google ID token. Returns the Google user or null.
    public static async Task<GoogleUser?> VerifyGoogle(string credential, string clientId)
    {
        if (string.IsNullOrEmpty(credential) || credential.Length > 4096) return null;
        try
        {
            using var res = await Http.GetAsync("https://oauth2.googleapis.com/tokeninfo?id_token=" + Uri.EscapeDataString(credential));
            if (!res.IsSuccessStatusCode) return null;
            using var doc = JsonDocument.Parse(await res.Content.ReadAsStringAsync());
            var j = doc.RootElement;
            string S(string k) => j.TryGetProperty(k, out var v) ? v.ToString() : "";
            if (S("aud") != clientId) return null;
            if (S("iss") is not ("accounts.google.com" or "https://accounts.google.com")) return null;
            if (!long.TryParse(S("exp"), out var exp) || DateTimeOffset.FromUnixTimeSeconds(exp) < DateTimeOffset.UtcNow) return null;
            var sub = S("sub"); if (sub.Length == 0) return null;
            var name = S("given_name"); if (name.Length == 0) name = S("name");
            name = new string(name.Where(ch => !char.IsControl(ch)).Take(30).ToArray()).Trim();
            return new GoogleUser(sub, name.Length == 0 ? "friend" : name, S("email"), S("email_verified") == "true");
        }
        catch { return null; }
    }

    /// Creates the user if new, then a new session. Returns the session token (shown to the client once).
    public string IdFor(string googleSub) => Sha($"{salt}|google|{googleSub}")[..32];

    public (string Token, string Uid) Login(string googleSub, string name, bool admin = false)
    {
        var id = IdFor(googleSub);
        var now = DateTime.UtcNow.ToString("o");
        Exec("""
            INSERT INTO users (id, name, created_at, seen_at) VALUES ($id, $n, $t, $t)
            ON CONFLICT(id) DO UPDATE SET seen_at = $t
            """, ("$id", id), ("$n", RandomNick()), ("$t", now));
        Exec("UPDATE users SET admin = $a WHERE id = $id", ("$a", admin ? 1 : 0), ("$id", id));
        var token = Convert.ToBase64String(RandomNumberGenerator.GetBytes(32)).Replace('+', '-').Replace('/', '_').TrimEnd('=');
        Exec("INSERT INTO sessions (token_hash, user_id, created_at) VALUES ($h, $u, $t)", ("$h", Sha(token)), ("$u", id), ("$t", now));
        return (token, id);
    }

    /// The user id for the request's Bearer token, or null.
    public string? UserFor(HttpRequest req)
    {
        var h = req.Headers.Authorization.ToString();
        if (!h.StartsWith("Bearer ") || h.Length > 200) return null;
        var uid = Scalar<string>("SELECT user_id FROM sessions WHERE token_hash = $h AND created_at > $t",
            ("$h", Sha(h[7..].Trim())), ("$t", DateTime.UtcNow.AddDays(-90).ToString("o")));
        if (uid is not null) Exec("UPDATE users SET seen_at = $t WHERE id = $u", ("$t", DateTime.UtcNow.ToString("o")), ("$u", uid));
        return uid;
    }

    static readonly string[] NickA = ["Sparkly", "Sleepy", "Happy", "Brave", "Cosy", "Sunny", "Lucky", "Dreamy", "Bubbly", "Shy", "Gentle", "Starry", "Snowy", "Peachy", "Fluffy", "Cheerful", "Tiny", "Swift", "Golden", "Minty"];
    static readonly string[] NickB = ["Tteokbokki", "Hotteok", "Bingsu", "Mandu", "Gimbap", "Kimchi", "Hodu", "Bungeoppang", "Tiger", "Magpie", "Bunny", "Panda", "Lightstick", "Hanbok", "Dalgona", "Yuja", "Maknae", "Chingu", "Haetae", "Camellia"];
    public static string RandomNick() =>
        $"{NickA[RandomNumberGenerator.GetInt32(NickA.Length)]} {NickB[RandomNumberGenerator.GetInt32(NickB.Length)]} {RandomNumberGenerator.GetInt32(10, 1000)}";

    void SetName(string uid, string name) =>
        Exec("UPDATE users SET name = $n WHERE id = $u; UPDATE comments SET name = $n WHERE user_id = $u", ("$n", name), ("$u", uid));
    void SetNameEverywhere(string uid, string name)
    {
        SetName(uid, name);
        try { Exec("UPDATE questions SET name = $n WHERE user_id = $u; UPDATE corrections SET name = $n WHERE user_id = $u", ("$n", name), ("$u", uid)); } catch (SqliteException) { }
    }

    /// Change the nickname (allowed once). Returns null on success, or an error code.
    public string? ChangeNick(string uid, string? raw)
    {
        var n = System.Text.RegularExpressions.Regex.Replace((raw ?? "").Trim(), @"\s+", " ");
        if (n.Length is < 2 or > 20) return "length";
        if (!System.Text.RegularExpressions.Regex.IsMatch(n, @"^[\p{L}\p{N} _.\-]+$")) return "chars";
        if (System.Text.RegularExpressions.Regex.IsMatch(n, @"admin|kchingu|운영자|관리자|official", System.Text.RegularExpressions.RegexOptions.IgnoreCase)) return "taken";
        if ((Scalar<long?>("SELECT nick_changes FROM users WHERE id = $u", ("$u", uid)) ?? 1) >= 1) return "once";
        if (Scalar<long?>("SELECT 1 FROM users WHERE lower(name) = lower($n) AND id <> $u", ("$n", n), ("$u", uid)) == 1) return "taken";
        SetNameEverywhere(uid, n);
        Exec("UPDATE users SET nick_changes = nick_changes + 1 WHERE id = $u", ("$u", uid));
        return null;
    }

    public bool IsAdminUser(string uid) => Scalar<long?>("SELECT admin FROM users WHERE id = $u", ("$u", uid)) == 1;

    public string NameOf(string uid) => Scalar<string>("SELECT name FROM users WHERE id = $u", ("$u", uid)) ?? "friend";

    public object? Me(string uid)
    {
        using var c = Open(); using var cmd = c.CreateCommand();
        cmd.CommandText = "SELECT name, data, created_at, email, news_at, admin, nick_changes FROM users WHERE id = $u"; cmd.Parameters.AddWithValue("$u", uid);
        using var r = cmd.ExecuteReader(); if (!r.Read()) return null;
        return new { name = r.GetString(0), data = JsonDocument.Parse(r.GetString(1)).RootElement.Clone(), createdAt = r.GetString(2),
            news = r.IsDBNull(3) ? null : new { email = r.GetString(3), since = r.IsDBNull(4) ? null : r.GetString(4) },
            admin = r.GetInt64(5) == 1 ? true : (bool?)null, nickChangeLeft = r.GetInt64(6) == 0 };
    }

    public bool SaveData(string uid, JsonElement data)
    {
        if (data.ValueKind != JsonValueKind.Object) return false;
        var json = data.GetRawText();
        if (Encoding.UTF8.GetByteCount(json) > MaxDataBytes) return false;
        Exec("UPDATE users SET data = $d WHERE id = $u", ("$d", json), ("$u", uid));
        return true;
    }

    public void SetNews(string uid, string? email, string? lang) =>
        Exec("UPDATE users SET email = $e, news_at = $t, lang = $l WHERE id = $u",
            ("$e", email), ("$t", email is null ? null : DateTime.UtcNow.ToString("o")), ("$l", email is null ? null : lang), ("$u", uid));

    public List<object> Subscribers()
    {
        using var c = Open(); using var cmd = c.CreateCommand();
        cmd.CommandText = "SELECT name, email, lang, news_at FROM users WHERE email IS NOT NULL ORDER BY news_at";
        using var r = cmd.ExecuteReader(); var list = new List<object>();
        while (r.Read()) list.Add(new { name = r.GetString(0), email = r.GetString(1), lang = r.IsDBNull(2) ? "en" : r.GetString(2), since = r.IsDBNull(3) ? "" : r.GetString(3) });
        return list;
    }

    public void Logout(HttpRequest req)
    {
        var h = req.Headers.Authorization.ToString();
        if (h.StartsWith("Bearer ")) Exec("DELETE FROM sessions WHERE token_hash = $h", ("$h", Sha(h[7..].Trim())));
    }

    // Comments written while signed in are deleted with the account (they are personal data).
    public void Delete(string uid) => Exec("DELETE FROM sessions WHERE user_id = $u; DELETE FROM users WHERE id = $u; DELETE FROM comments WHERE user_id = $u; DELETE FROM questions WHERE user_id = $u; DELETE FROM corrections WHERE user_id = $u", ("$u", uid));
}

static class AccountEndpoints
{
    public static void MapAccounts(this WebApplication app, AccountStore store, string? googleClientId, Func<HttpRequest, bool> isAdmin, ISet<string>? adminEmails = null)
    {
        // The site asks this to decide whether to show "Sign in" (the OAuth client id is public by design).
        app.MapGet("/api/auth/config", () => Results.Ok(new { google = string.IsNullOrEmpty(googleClientId) ? null : googleClientId }));

        app.MapPost("/api/auth/google", async (GoogleLoginIn input) =>
        {
            if (string.IsNullOrEmpty(googleClientId)) return Results.NotFound();
            if (await AccountStore.VerifyGoogle(input.Credential ?? "", googleClientId) is not { } g) return Results.Json(new { error = "invalid" }, statusCode: 401);
            var admin = g.EmailVerified && adminEmails is not null && adminEmails.Contains(g.Email.Trim().ToLowerInvariant());
            var (token, uid) = store.Login(g.Sub, g.Name, admin);
            return Results.Ok(new { token, me = store.Me(uid) });
        });

        // Newsletter: opting in needs a fresh Google sign-in token so we store the verified email of THIS account (explicit consent).
        app.MapPost("/api/me/news", async (NewsIn input, HttpRequest req) =>
        {
            if (store.UserFor(req) is not { } uid) return Results.Unauthorized();
            if (!input.On) { store.SetNews(uid, null, null); return Results.Ok(new { news = (object?)null }); }
            if (string.IsNullOrEmpty(googleClientId)) return Results.NotFound();
            if (await AccountStore.VerifyGoogle(input.Credential ?? "", googleClientId) is not { } g || store.IdFor(g.Sub) != uid || !g.EmailVerified || g.Email.Length is 0 or > 200)
                return Results.Json(new { error = "reauth" }, statusCode: 401);
            var lang = req.Headers.AcceptLanguage.ToString().StartsWith("ko") ? "ko" : "en";
            store.SetNews(uid, g.Email, req.Query["lang"] == "ko" ? "ko" : req.Query["lang"] == "en" ? "en" : lang);
            return Results.Ok(new { news = new { email = g.Email } });
        });

        app.MapGet("/api/admin/subscribers", (HttpRequest req) => isAdmin(req) ? Results.Ok(store.Subscribers()) : Results.Unauthorized());

        app.MapGet("/api/me", (HttpRequest req) => store.UserFor(req) is { } uid && store.Me(uid) is { } me ? Results.Ok(me) : Results.Unauthorized());

        app.MapPost("/api/me/nick", (NickIn input, HttpRequest req) =>
        {
            if (store.UserFor(req) is not { } uid) return Results.Unauthorized();
            return store.ChangeNick(uid, input.Name) is { } err ? Results.BadRequest(new { error = err }) : Results.Ok(store.Me(uid));
        });

        app.MapPut("/api/me/data", (MeDataIn input, HttpRequest req) =>
            store.UserFor(req) is not { } uid ? Results.Unauthorized() :
            store.SaveData(uid, input.Data) ? Results.Ok(new { ok = true }) : Results.BadRequest(new { error = "data" }));

        // GDPR: right of access (download everything we hold) and right to erasure.
        app.MapGet("/api/me/export", (HttpRequest req) =>
            store.UserFor(req) is { } uid && store.Me(uid) is { } me
                ? Results.Json(me, contentType: "application/json", statusCode: 200)
                : Results.Unauthorized());

        app.MapPost("/api/auth/logout", (HttpRequest req) => { store.Logout(req); return Results.Ok(new { ok = true }); });

        app.MapDelete("/api/me", (HttpRequest req) =>
        {
            if (store.UserFor(req) is not { } uid) return Results.Unauthorized();
            store.Delete(uid);
            return Results.Ok(new { ok = true });
        });
    }
}
