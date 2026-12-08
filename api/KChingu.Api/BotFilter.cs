// Bot check for the cookie-free stats (/api/hit, /api/out). The beacon is sent by the page's own script,
// so a real visitor is always a browser calling us from our own page. Three cheap checks:
// 1. a known bot / crawler / script name in the User-Agent (or no User-Agent at all),
// 2. a header every real browser sends with fetch() (Accept-Language),
// 3. Sec-Fetch-Site, when the browser sends it, must say the call came from our own site.
// Visitors who still load more than HeavyVisitorCap pages a day are dropped later (see AddHit).
using System.Text.RegularExpressions;

static class BotFilter
{
    static readonly Regex BotUa = new(
        @"(?<!cu)bot\b|crawl|spider|slurp|preview|headless|inspectiontool|lighthouse|pagespeed|gtmetrix|pingdom|uptime|monitor|" +
        @"facebookexternalhit|meta-external|embedly|quora link|skypeuripreview|bitlybot|" +
        @"curl/|wget/|python|aiohttp|httpx|requests/|java/|okhttp|go-http|node-fetch|axios|undici|got \(|libwww|httpclient|" +
        @"scrapy|phantomjs|selenium|puppeteer|playwright|electron/|chrome-lighthouse|ahrefs|semrush|mj12|dotbot|petalbot|bytespider|" +
        @"gptbot|chatgpt-user|claude|anthropic|perplexity|ccbot|bingpreview|archive\.org|ia_archiver",
        RegexOptions.IgnoreCase | RegexOptions.Compiled);

    public static bool IsBotUserAgent(string? ua) => string.IsNullOrWhiteSpace(ua) || ua.Length < 20 || BotUa.IsMatch(ua);

    public static bool IsBot(HttpRequest req)
    {
        if (IsBotUserAgent(req.Headers.UserAgent.ToString())) return true;
        if (string.IsNullOrWhiteSpace(req.Headers.AcceptLanguage.ToString())) return true;
        var site = req.Headers["Sec-Fetch-Site"].ToString();
        // Older browsers don't send it; when sent, a beacon from our own page says same-origin.
        if (site.Length > 0 && site != "same-origin") return true;
        return false;
    }
}
