using Microsoft.AspNetCore.Components.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using HandInHand.Components;
using HandInHand.Components.Account;
using HandInHand.Data;
using HandInHand.Services;
using System.Security.Claims;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.HttpOverrides;

var builder = WebApplication.CreateBuilder(args);

// Add services to the container.
builder.Services.AddRazorComponents()
    .AddInteractiveServerComponents();

builder.Services.AddCascadingAuthenticationState();
builder.Services.AddScoped<IdentityRedirectManager>();
builder.Services.AddScoped<AuthenticationStateProvider, IdentityRevalidatingAuthenticationStateProvider>();

builder.Services.AddAuthentication(options =>
    {
        options.DefaultScheme = IdentityConstants.ApplicationScheme;
        options.DefaultSignInScheme = IdentityConstants.ExternalScheme;
    })
    .AddIdentityCookies();

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection") ?? throw new InvalidOperationException("Connection string 'DefaultConnection' not found.");
// The factory is used by app services (safe for long-lived Blazor circuits);
// it also registers a scoped ApplicationDbContext for ASP.NET Identity.
builder.Services.AddDbContextFactory<ApplicationDbContext>(options =>
    options.UseSqlite(connectionString));
builder.Services.AddDatabaseDeveloperPageExceptionFilter();

builder.Services.AddIdentityCore<ApplicationUser>(options =>
    {
        // TODO before public launch: send real confirmation emails and set this back to true.
        options.SignIn.RequireConfirmedAccount = false;
        options.Stores.SchemaVersion = IdentitySchemaVersions.Version3;
    })
    .AddEntityFrameworkStores<ApplicationDbContext>()
    .AddSignInManager()
    .AddDefaultTokenProviders();

builder.Services.AddSingleton<IEmailSender<ApplicationUser>, IdentityNoOpEmailSender>();

// Keep login cookies valid across restarts and deploys.
if (builder.Configuration["DataProtection:KeysFolder"] is { Length: > 0 } keysFolder)
    builder.Services.AddDataProtection().PersistKeysToFileSystem(new DirectoryInfo(keysFolder)).SetApplicationName("HandInHand");

// Behind the Caddy reverse proxy: trust its X-Forwarded-Proto so the app knows requests are HTTPS.
builder.Services.Configure<ForwardedHeadersOptions>(o => o.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto);

builder.Services.AddSingleton<PhotoStore>();
builder.Services.AddSingleton<ChatNotifier>();
builder.Services.AddScoped<MatchService>();

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    scope.ServiceProvider.GetRequiredService<ApplicationDbContext>().Database.Migrate();
    if (app.Environment.IsDevelopment())
        await DevSeed.RunAsync(scope.ServiceProvider);
}

app.UseForwardedHeaders();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseMigrationsEndPoint();
}
else
{
    app.UseExceptionHandler("/Error", createScopeForErrors: true);
    // The default HSTS value is 30 days. You may want to change this for production scenarios, see https://aka.ms/aspnetcore-hsts.
    app.UseHsts();
}
app.UseStatusCodePagesWithReExecute("/not-found", createScopeForStatusCodePages: true);
app.UseHttpsRedirection();

app.UseAntiforgery();

app.MapStaticAssets();
app.MapRazorComponents<App>()
    .AddInteractiveServerRenderMode();

// Photos are never public files. Each request is checked against the reveal stage.
app.MapGet("/photos/{ownerId}/{kind}", async (string ownerId, PhotoKind kind, ClaimsPrincipal user, MatchService matches, HttpContext http) =>
{
    var viewerId = user.FindFirstValue(ClaimTypes.NameIdentifier);
    if (viewerId is null) return Results.Unauthorized();
    var path = await matches.PhotoPathForViewerAsync(viewerId, ownerId, kind);
    if (path is null) return Results.NotFound();
    http.Response.Headers.CacheControl = "private, no-store";
    return Results.File(path, "image/jpeg");
}).RequireAuthorization();

// Add additional endpoints required by the Identity /Account Razor components.
app.MapAdditionalIdentityEndpoints();

app.Run();
