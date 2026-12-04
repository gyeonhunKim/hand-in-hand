// Real flight prices for the "My Korea trip" planner (/my-trip/), from the Travelpayouts (Aviasales) Data API.
// Prices are cached fares that travellers found in the last days, not live quotes, so the page says "check the final price".
// Needs TravelpayoutsToken (GitHub secret TRAVELPAYOUTS_TOKEN). Without it the endpoint answers enabled=false and the page
// shows search links instead. Results are cached for 6 hours to keep API calls low.

using System.Collections.Concurrent;
using System.Text.Json;
using System.Text.RegularExpressions;

record FlightOffer(decimal Price, string Airline, int Transfers, int ReturnTransfers, int Duration, string DepartAt, string? ReturnAt, string Link);
record FlightDay(string Date, decimal Price, int Transfers);
record FlightResult(bool Enabled, string Currency, List<FlightOffer> Offers, List<FlightDay> Days);

sealed class FlightPrices(string? token, string marker, ILogger log)
{
    static readonly HttpClient Http = new() { Timeout = TimeSpan.FromSeconds(12) };
    static readonly Regex Iata = new("^[A-Z]{3}$", RegexOptions.Compiled);
    static readonly HashSet<string> Currencies = ["eur", "usd", "gbp", "huf", "pln", "czk", "chf", "sek", "nok", "dkk", "ron", "cad", "aud", "jpy", "sgd", "krw"];
    readonly ConcurrentDictionary<string, (DateTime At, FlightResult Result)> cache = new();
    public bool Enabled => !string.IsNullOrWhiteSpace(token);

    public static bool ValidAirport(string? s) => s is not null && Iata.IsMatch(s);
    public static bool ValidDate(string? s) => DateOnly.TryParseExact(s, "yyyy-MM-dd", out var d) && d >= DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-1)) && d <= DateOnly.FromDateTime(DateTime.UtcNow.AddDays(365));
    public static string Cur(string? c) => c is not null && Currencies.Contains(c.ToLowerInvariant()) ? c.ToLowerInvariant() : "eur";

    public async Task<FlightResult> Search(string from, string to, string depart, string? ret, string cur)
    {
        if (!Enabled) return new(false, cur, [], []);
        var key = $"{from}|{to}|{depart}|{ret}|{cur}";
        if (cache.TryGetValue(key, out var hit) && DateTime.UtcNow - hit.At < TimeSpan.FromHours(6)) return hit.Result;
        var offers = new List<FlightOffer>(); var days = new List<FlightDay>();
        try
        {
            // 1) Cheapest fares for the exact dates.
            var q = $"https://api.travelpayouts.com/aviasales/v3/prices_for_dates?origin={from}&destination={to}&departure_at={depart}"
                  + (ret is null ? "&one_way=true" : $"&return_at={ret}&one_way=false") + $"&currency={cur}&sorting=price&limit=6&unique=false&token={token}";
            using (var doc = JsonDocument.Parse(await Http.GetStringAsync(q)))
                if (doc.RootElement.TryGetProperty("data", out var data) && data.ValueKind == JsonValueKind.Array)
                    foreach (var t in data.EnumerateArray())
                        offers.Add(new(
                            t.GetProperty("price").GetDecimal(), Str(t, "airline"), Int(t, "transfers"), Int(t, "return_transfers"),
                            Int(t, "duration_to") is > 0 and var d ? d : Int(t, "duration"), Str(t, "departure_at"), t.TryGetProperty("return_at", out var r) ? r.GetString() : null,
                            WithMarker("https://www.aviasales.com" + Str(t, "link"))));
            // 2) Cheapest one-way price for each departure day of that month, to help pick dates.
            var month = depart[..7];
            var g = $"https://api.travelpayouts.com/aviasales/v3/grouped_prices?origin={from}&destination={to}&departure_at={month}&group_by=departure_at&currency={cur}&token={token}";
            using (var doc = JsonDocument.Parse(await Http.GetStringAsync(g)))
                if (doc.RootElement.TryGetProperty("data", out var data) && data.ValueKind == JsonValueKind.Object)
                    foreach (var p in data.EnumerateObject())
                        days.Add(new(p.Name, p.Value.GetProperty("price").GetDecimal(), Int(p.Value, "transfers")));
            days.Sort((a, b) => string.CompareOrdinal(a.Date, b.Date));
        }
        catch (Exception e) { log.LogWarning("Flight prices failed: {Message}", e.Message); }
        var result = new FlightResult(true, cur, offers, days);
        if (cache.Count > 2000) cache.Clear();
        cache[key] = (DateTime.UtcNow, result);
        return result;
    }

    string WithMarker(string url) => url + (url.Contains('?') ? "&" : "?") + "marker=" + Uri.EscapeDataString(marker);
    static string Str(JsonElement e, string k) => e.TryGetProperty(k, out var v) && v.ValueKind == JsonValueKind.String ? v.GetString()! : "";
    static int Int(JsonElement e, string k) => e.TryGetProperty(k, out var v) && v.ValueKind == JsonValueKind.Number ? v.GetInt32() : 0;
}
