# Hand in Hand

A dating app where looks come last: **words first, hands next, faces last.**

## How it works
1. **Words** — people meet through their answers to three questions.
2. **Hands** — after at least 6 messages, both people must agree to show their hands.
3. **Faces** — both people must agree again to show their faces.

Photos are never public files. Every photo request is checked against the pair's stage,
and every upload is re-encoded to remove metadata such as GPS location.

## Run locally
Requires the .NET 10 SDK.

```bash
cd src/HandInHand
ASPNETCORE_ENVIRONMENT=Development dotnet run
```

In Development, demo members are created (e.g. `luca@demo.handinhand`, password `Demo123!`)
and they like every new member, so you can try matching and chat on your own.

## Stack
ASP.NET Core / Blazor (Interactive Server), ASP.NET Core Identity, EF Core + SQLite, SkiaSharp.

## Before a public launch
- Real email confirmation (`RequireConfirmedAccount = true`) and an email sender
- Privacy policy and terms (GDPR), account deletion that also removes photos
- Photo moderation, rate limiting, admin view for reports
- Production database and photo storage with backups
