// "Ask a Korean": visitors send a question about Korea (travel, Korean, K-culture, Europe -> Korea).
// The owner picks some in /admin and answers them; answered questions are shown on /ask/.
// No email is collected. Unanswered questions are deleted after 90 days.

using Microsoft.Data.Sqlite;

record QuestionIn(string? Name, string? Topic, string? Text, string? Lang, string? Website);
record QuestionPublic(long Id, string Name, string Topic, string Text, string Answer, string Lang, DateTime AnsweredAt);
record QuestionAdmin(long Id, string Name, string Topic, string Text, string Lang, string Status, string? Answer, DateTime CreatedAt);
record QuestionReview(string? Answer, string? Status, string? Text);

sealed class QuestionStore
{
    readonly string cs;
    public static readonly string[] Topics = ["travel", "korean", "kpop", "drama", "food", "europe", "other"];

    public QuestionStore(string path)
    {
        cs = new SqliteConnectionStringBuilder { DataSource = path }.ToString();
        Exec("""
            CREATE TABLE IF NOT EXISTS questions (
              id INTEGER PRIMARY KEY AUTOINCREMENT, voter TEXT NOT NULL, name TEXT NOT NULL, topic TEXT NOT NULL,
              text TEXT NOT NULL, lang TEXT NOT NULL, status TEXT NOT NULL, answer TEXT, created_at TEXT NOT NULL, answered_at TEXT);
            CREATE INDEX IF NOT EXISTS ix_questions_voter ON questions(voter, created_at);
            """);
        // Linked to a My KChingu account (questions need sign-in since Dec 2026).
        if (!Query("PRAGMA table_info(questions)", r => r.GetString(1)).Contains("user_id")) Exec("ALTER TABLE questions ADD COLUMN user_id TEXT");
    }

    SqliteConnection Open() { var c = new SqliteConnection(cs); c.Open(); return c; }
    void Exec(string sql, params (string, object?)[] args)
    {
        using var c = Open(); using var cmd = c.CreateCommand(); cmd.CommandText = sql;
        foreach (var (k, v) in args) cmd.Parameters.AddWithValue(k, v ?? DBNull.Value);
        cmd.ExecuteNonQuery();
    }
    List<T> Query<T>(string sql, Func<SqliteDataReader, T> map, params (string, object?)[] args)
    {
        using var c = Open(); using var cmd = c.CreateCommand(); cmd.CommandText = sql;
        foreach (var (k, v) in args) cmd.Parameters.AddWithValue(k, v ?? DBNull.Value);
        using var r = cmd.ExecuteReader(); var list = new List<T>(); while (r.Read()) list.Add(map(r)); return list;
    }
    static DateTime When(string s) => DateTime.Parse(s, null, System.Globalization.DateTimeStyles.RoundtripKind);

    public long TodayCount(string voter) =>
        Query("SELECT COUNT(*) FROM questions WHERE voter=$v AND created_at > $d", r => r.GetInt64(0),
            ("$v", voter), ("$d", DateTime.UtcNow.AddDays(-1).ToString("O")))[0];

    public void Add(string voter, string name, string topic, string text, string lang, string? uid = null) =>
        Exec("INSERT INTO questions(voter, name, topic, text, lang, status, created_at, user_id) VALUES ($v,$n,$t,$x,$l,'new',$c,$u)",
            ("$v", voter), ("$n", name), ("$t", topic), ("$x", text), ("$l", lang), ("$c", DateTime.UtcNow.ToString("O")), ("$u", uid));

    /// The signed-in user's own questions (for My KChingu).
    public List<object> Mine(string uid) =>
        Query("SELECT id, topic, text, status, answer, created_at FROM questions WHERE user_id=$u ORDER BY id DESC LIMIT 50",
            r => (object)new { id = r.GetInt64(0), topic = r.GetString(1), text = r.GetString(2), status = r.GetString(3), answer = r.IsDBNull(4) ? null : r.GetString(4), createdAt = When(r.GetString(5)) }, ("$u", uid));

    public List<QuestionPublic> Answered(int limit) =>
        Query("SELECT id, name, topic, text, answer, lang, answered_at FROM questions WHERE status='answered' ORDER BY answered_at DESC LIMIT $n",
            r => new QuestionPublic(r.GetInt64(0), r.GetString(1), r.GetString(2), r.GetString(3), r.GetString(4), r.GetString(5), When(r.GetString(6))), ("$n", limit));

    public List<QuestionAdmin> Recent(int limit) =>
        Query("SELECT id, name, topic, text, lang, status, answer, created_at FROM questions ORDER BY (status<>'new'), id DESC LIMIT $n",
            r => new QuestionAdmin(r.GetInt64(0), r.GetString(1), r.GetString(2), r.GetString(3), r.GetString(4), r.GetString(5),
                r.IsDBNull(6) ? null : r.GetString(6), When(r.GetString(7))), ("$n", limit));

    public bool Review(long id, string status, string? answer, string? text)
    {
        var n = Query("SELECT COUNT(*) FROM questions WHERE id=$id", r => r.GetInt64(0), ("$id", id))[0];
        if (n == 0) return false;
        Exec("UPDATE questions SET status=$s, answer=$a, text=COALESCE($x, text), answered_at=CASE WHEN $s='answered' THEN COALESCE(answered_at, $t) ELSE NULL END WHERE id=$id",
            ("$s", status), ("$a", answer), ("$x", text), ("$t", DateTime.UtcNow.ToString("O")), ("$id", id));
        return true;
    }

    public void Delete(long id) => Exec("DELETE FROM questions WHERE id=$id", ("$id", id));
    public void DeleteOld() => Exec("DELETE FROM questions WHERE status<>'answered' AND created_at < $d", ("$d", DateTime.UtcNow.AddDays(-90).ToString("O")));
}
