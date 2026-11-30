using HandInHand.Services;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using SkiaSharp;

namespace HandInHand.Data;

/// <summary>
/// Development only: creates a few demo members (password "Demo123!") who have
/// already liked everyone, so Discover, matching and chat can be tried alone.
/// </summary>
public static class DevSeed
{
    public const string Password = "Demo123!";

    private static readonly (string Name, Gender G, ShowMe S, string City, string Country, int Born, string About, string A1, string A2, string A3, uint Color)[] People =
    [
        ("Luca", Gender.Woman, ShowMe.Everyone, "Budapest", "Hungary", 1995, "Ceramics teacher. My hands are usually covered in clay.",
            "Throwing bowls on the wheel. Hours disappear.", "Market in the morning, long lunch, a book by the Danube.", "Slow is often faster.", 0xC98B6BFF),
        ("Mina", Gender.Woman, ShowMe.Men, "Vienna", "Austria", 1992, "Nurse on night shifts, baker on weekends.",
            "Kneading dough at 2am after a shift.", "Sleeping in, then a bike ride to a lake.", "Kindness is a skill you can practise.", 0xE0B48CFF),
        ("Daniel", Gender.Man, ShowMe.Women, "Berlin", "Germany", 1990, "I fix old bicycles and give them away.",
            "Taking apart something broken.", "Repair café, then cooking for friends.", "Most things can be repaired, including people.", 0x8D6E63FF),
        ("Sofia", Gender.Woman, ShowMe.Everyone, "Lisbon", "Portugal", 1998, "Piano student. Bad at small talk, good at long talks.",
            "Practising one bar of Chopin for an hour.", "Ocean, notebook, no phone.", "Silence in a conversation is not awkward.", 0xF1C27DFF),
    ];

    public static async Task RunAsync(IServiceProvider services)
    {
        var db = services.GetRequiredService<ApplicationDbContext>();
        if (await db.Profiles.AnyAsync()) return;

        var users = services.GetRequiredService<UserManager<ApplicationUser>>();
        var photos = services.GetRequiredService<PhotoStore>();

        foreach (var p in People)
        {
            var email = $"{p.Name.ToLowerInvariant()}@demo.handinhand";
            var user = new ApplicationUser { UserName = email, Email = email, EmailConfirmed = true };
            var result = await users.CreateAsync(user, Password);
            if (!result.Succeeded) continue;

            db.Profiles.Add(new Profile
            {
                UserId = user.Id, DisplayName = p.Name, Gender = p.G, ShowMe = p.S, City = p.City, Country = p.Country,
                BirthYear = p.Born, About = p.About, Answer1 = p.A1, Answer2 = p.A2, Answer3 = p.A3,
                HandPhoto = await PlaceholderAsync(photos, p.Color), FacePhoto = await PlaceholderAsync(photos, p.Color - 0x20202000),
                AgreedToTermsAt = DateTime.UtcNow,
            });
        }
        await db.SaveChangesAsync();
    }

    /// <summary>Demo members like every new member, so you get matches immediately.</summary>
    public static async Task LikeNewMemberAsync(ApplicationDbContext db, string newUserId)
    {
        var demoIds = await db.Users.Where(u => u.Email!.EndsWith("@demo.handinhand")).Select(u => u.Id).ToListAsync();
        foreach (var id in demoIds.Where(id => id != newUserId))
            if (!await db.Swipes.AnyAsync(s => s.FromUserId == id && s.ToUserId == newUserId))
                db.Swipes.Add(new Swipe { FromUserId = id, ToUserId = newUserId, Liked = true });
        await db.SaveChangesAsync();
    }

    private static async Task<string> PlaceholderAsync(PhotoStore photos, uint rgba)
    {
        using var bitmap = new SKBitmap(600, 600);
        bitmap.Erase(new SKColor((byte)(rgba >> 24), (byte)(rgba >> 16), (byte)(rgba >> 8)));
        using var png = SKImage.FromBitmap(bitmap).Encode(SKEncodedImageFormat.Png, 100);
        using var ms = new MemoryStream(png.ToArray());
        return await photos.SaveAsync(ms);
    }
}
