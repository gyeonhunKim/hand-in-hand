using HandInHand.Data;
using Microsoft.EntityFrameworkCore;

namespace HandInHand.Services;

public record MatchSummary(int MatchId, Profile Other, RevealStage Stage, string? LastMessage, DateTime LastActivity);

public class MatchService(IDbContextFactory<ApplicationDbContext> dbFactory, PhotoStore photos, ChatNotifier notifier, IWebHostEnvironment env)
{
    /// <summary>Messages the pair must exchange before hands can be revealed: talk first.</summary>
    public const int MessagesBeforeHands = 6;

    // ---------- Profile ----------

    public async Task<Profile?> GetProfileAsync(string userId)
    {
        await using var db = await dbFactory.CreateDbContextAsync();
        return await db.Profiles.AsNoTracking().FirstOrDefaultAsync(p => p.UserId == userId);
    }

    public async Task SaveProfileAsync(Profile profile)
    {
        if (profile.Age < Profile.MinAge)
            throw new InvalidOperationException($"You must be at least {Profile.MinAge} to use Hand in Hand.");

        await using var db = await dbFactory.CreateDbContextAsync();
        var existing = await db.Profiles.FindAsync(profile.UserId);
        if (existing is null)
        {
            profile.AgreedToTermsAt = DateTime.UtcNow;
            db.Profiles.Add(profile);
            if (env.IsDevelopment()) await DevSeed.LikeNewMemberAsync(db, profile.UserId);
        }
        else
        {
            // Photos are changed only through SetPhotoAsync.
            profile.HandPhoto = existing.HandPhoto;
            profile.FacePhoto = existing.FacePhoto;
            profile.AgreedToTermsAt = existing.AgreedToTermsAt;
            profile.CreatedAt = existing.CreatedAt;
            db.Entry(existing).CurrentValues.SetValues(profile);
        }
        await db.SaveChangesAsync();
    }

    public async Task SetPhotoAsync(string userId, PhotoKind kind, Stream image)
    {
        await using var db = await dbFactory.CreateDbContextAsync();
        var profile = await db.Profiles.FindAsync(userId)
            ?? throw new InvalidOperationException("Save your profile before adding photos.");

        var fileName = await photos.SaveAsync(image);
        var old = profile.PhotoFile(kind);
        if (kind == PhotoKind.Hand) profile.HandPhoto = fileName; else profile.FacePhoto = fileName;
        await db.SaveChangesAsync();
        photos.Delete(old);
    }

    /// <summary>
    /// The privacy rule of the whole app. You always see your own photos.
    /// Someone else's hand needs a match at the Hands stage; a face needs Faces.
    /// </summary>
    public async Task<string?> PhotoPathForViewerAsync(string viewerId, string ownerId, PhotoKind kind)
    {
        await using var db = await dbFactory.CreateDbContextAsync();
        var owner = await db.Profiles.AsNoTracking().FirstOrDefaultAsync(p => p.UserId == ownerId);
        if (owner is null) return null;

        if (viewerId != ownerId)
        {
            var needed = kind == PhotoKind.Hand ? RevealStage.Hands : RevealStage.Faces;
            var (a, b) = Order(viewerId, ownerId);
            var allowed = await db.Matches.AnyAsync(m =>
                m.UserAId == a && m.UserBId == b && !m.Closed && m.Stage >= needed);
            if (!allowed) return null;
        }
        return photos.PathFor(owner.PhotoFile(kind));
    }

    // ---------- Discover ----------

    public async Task<Profile?> NextCandidateAsync(string userId)
    {
        await using var db = await dbFactory.CreateDbContextAsync();
        var me = await db.Profiles.AsNoTracking().FirstOrDefaultAsync(p => p.UserId == userId);
        if (me is null || !me.IsComplete) return null;

        var seen = db.Swipes.Where(s => s.FromUserId == userId).Select(s => s.ToUserId);
        var blocked = db.Blocks.Where(b => b.BlockerId == userId).Select(b => b.BlockedId)
            .Concat(db.Blocks.Where(b => b.BlockedId == userId).Select(b => b.BlockerId));

        var candidates = await db.Profiles.AsNoTracking()
            .Where(p => p.UserId != userId
                        && !seen.Contains(p.UserId)
                        && !blocked.Contains(p.UserId)
                        && p.HandPhoto != null && p.FacePhoto != null)
            .OrderBy(p => p.CreatedAt)
            .Take(200)
            .ToListAsync();

        // Both people must want to see each other.
        return candidates.FirstOrDefault(p => me.WantsToSee(p.Gender) && p.WantsToSee(me.Gender));
    }

    /// <summary>Records a decision. Returns the new match id when both liked each other.</summary>
    public async Task<int?> SwipeAsync(string userId, string targetId, bool liked)
    {
        await using var db = await dbFactory.CreateDbContextAsync();
        if (await db.Swipes.AnyAsync(s => s.FromUserId == userId && s.ToUserId == targetId)) return null;

        db.Swipes.Add(new Swipe { FromUserId = userId, ToUserId = targetId, Liked = liked });
        await db.SaveChangesAsync();
        if (!liked) return null;

        var likedBack = await db.Swipes.AnyAsync(s => s.FromUserId == targetId && s.ToUserId == userId && s.Liked);
        if (!likedBack) return null;

        var (a, b) = Order(userId, targetId);
        var match = await db.Matches.FirstOrDefaultAsync(m => m.UserAId == a && m.UserBId == b);
        if (match is null)
        {
            match = new Match { UserAId = a, UserBId = b };
            db.Matches.Add(match);
            await db.SaveChangesAsync();
        }
        return match.Id;
    }

    // ---------- Matches & chat ----------

    public async Task<List<MatchSummary>> GetMatchesAsync(string userId)
    {
        await using var db = await dbFactory.CreateDbContextAsync();
        var matches = await db.Matches.AsNoTracking()
            .Where(m => !m.Closed && (m.UserAId == userId || m.UserBId == userId))
            .Select(m => new
            {
                Match = m,
                Last = m.Messages.OrderByDescending(x => x.SentAt).FirstOrDefault(),
            })
            .ToListAsync();

        var otherIds = matches.Select(x => x.Match.OtherOf(userId)).ToList();
        var profiles = await db.Profiles.AsNoTracking().Where(p => otherIds.Contains(p.UserId)).ToDictionaryAsync(p => p.UserId);

        return matches
            .Where(x => profiles.ContainsKey(x.Match.OtherOf(userId)))
            .Select(x => new MatchSummary(x.Match.Id, profiles[x.Match.OtherOf(userId)], x.Match.Stage,
                x.Last?.Body, x.Last?.SentAt ?? x.Match.CreatedAt))
            .OrderByDescending(s => s.LastActivity)
            .ToList();
    }

    public async Task<Match?> GetMatchAsync(int matchId, string userId)
    {
        await using var db = await dbFactory.CreateDbContextAsync();
        var match = await db.Matches.AsNoTracking()
            .Include(m => m.Messages.OrderBy(x => x.SentAt))
            .FirstOrDefaultAsync(m => m.Id == matchId);
        return match is not null && match.Involves(userId) ? match : null;
    }

    public async Task SendMessageAsync(int matchId, string userId, string body)
    {
        body = body.Trim();
        if (body.Length == 0) return;
        if (body.Length > 1000) body = body[..1000];

        await using var db = await dbFactory.CreateDbContextAsync();
        var match = await db.Matches.FindAsync(matchId);
        if (match is null || match.Closed || !match.Involves(userId)) return;

        db.Messages.Add(new Message { MatchId = matchId, SenderId = userId, Body = body });
        await db.SaveChangesAsync();
        await notifier.NotifyAsync(matchId);
    }

    /// <summary>
    /// "I'm ready to show more." The stage moves forward only when BOTH people agree,
    /// and hands only after the pair has actually talked.
    /// </summary>
    public async Task<string?> RequestNextStageAsync(int matchId, string userId)
    {
        await using var db = await dbFactory.CreateDbContextAsync();
        var match = await db.Matches.FindAsync(matchId);
        if (match is null || match.Closed || !match.Involves(userId)) return "This conversation is no longer available.";
        if (match.Stage == RevealStage.Faces) return null;

        if (match.Stage == RevealStage.Words)
        {
            var count = await db.Messages.CountAsync(m => m.MatchId == matchId);
            if (count < MessagesBeforeHands)
                return $"Talk a little more first. Hands unlock after {MessagesBeforeHands} messages ({count} so far).";
        }

        if (match.UserAId == userId) match.AReadyForNext = true; else match.BReadyForNext = true;

        if (match.AReadyForNext && match.BReadyForNext)
        {
            match.Stage += 1;
            match.AReadyForNext = match.BReadyForNext = false;
        }
        await db.SaveChangesAsync();
        await notifier.NotifyAsync(matchId);
        return null;
    }

    public async Task UnmatchAsync(int matchId, string userId)
    {
        await using var db = await dbFactory.CreateDbContextAsync();
        var match = await db.Matches.FindAsync(matchId);
        if (match is null || !match.Involves(userId)) return;
        match.Closed = true;
        await db.SaveChangesAsync();
        await notifier.NotifyAsync(matchId);
    }

    public async Task BlockAndReportAsync(int matchId, string userId, string? reason)
    {
        await using var db = await dbFactory.CreateDbContextAsync();
        var match = await db.Matches.FindAsync(matchId);
        if (match is null || !match.Involves(userId)) return;
        var other = match.OtherOf(userId);

        match.Closed = true;
        if (!await db.Blocks.AnyAsync(b => b.BlockerId == userId && b.BlockedId == other))
            db.Blocks.Add(new Block { BlockerId = userId, BlockedId = other });
        if (!string.IsNullOrWhiteSpace(reason))
            db.Reports.Add(new Report { ReporterId = userId, ReportedId = other, Reason = reason.Trim()[..Math.Min(500, reason.Trim().Length)] });
        await db.SaveChangesAsync();
        await notifier.NotifyAsync(matchId);
    }

    /// <summary>
    /// Right to erasure (GDPR): removes the member's photos, profile, likes, matches,
    /// messages, blocks and reports. Called just before the login account is deleted.
    /// </summary>
    public async Task DeleteAllUserDataAsync(string userId)
    {
        await using var db = await dbFactory.CreateDbContextAsync();
        var profile = await db.Profiles.FindAsync(userId);
        if (profile is not null)
        {
            photos.Delete(profile.HandPhoto);
            photos.Delete(profile.FacePhoto);
            db.Profiles.Remove(profile);
        }

        var matchIds = await db.Matches.Where(m => m.UserAId == userId || m.UserBId == userId).Select(m => m.Id).ToListAsync();
        await db.Messages.Where(m => matchIds.Contains(m.MatchId)).ExecuteDeleteAsync();
        await db.Matches.Where(m => matchIds.Contains(m.Id)).ExecuteDeleteAsync();
        await db.Swipes.Where(x => x.FromUserId == userId || x.ToUserId == userId).ExecuteDeleteAsync();
        await db.Blocks.Where(b => b.BlockerId == userId || b.BlockedId == userId).ExecuteDeleteAsync();
        await db.Reports.Where(r => r.ReporterId == userId || r.ReportedId == userId).ExecuteDeleteAsync();
        await db.SaveChangesAsync();

        foreach (var id in matchIds) await notifier.NotifyAsync(id);
    }

    private static (string A, string B) Order(string x, string y) => string.CompareOrdinal(x, y) < 0 ? (x, y) : (y, x);
}
