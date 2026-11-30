using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace HandInHand.Data;

public class ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : IdentityDbContext<ApplicationUser>(options)
{
    public DbSet<Profile> Profiles => Set<Profile>();
    public DbSet<Swipe> Swipes => Set<Swipe>();
    public DbSet<Match> Matches => Set<Match>();
    public DbSet<Message> Messages => Set<Message>();
    public DbSet<Block> Blocks => Set<Block>();
    public DbSet<Report> Reports => Set<Report>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);

        builder.Entity<Profile>(e =>
        {
            e.HasKey(p => p.UserId);
            e.HasOne<ApplicationUser>().WithOne().HasForeignKey<Profile>(p => p.UserId).OnDelete(DeleteBehavior.Cascade);
            e.Property(p => p.DisplayName).HasMaxLength(30);
            e.Property(p => p.Country).HasMaxLength(60);
            e.Property(p => p.City).HasMaxLength(60);
            e.Property(p => p.About).HasMaxLength(500);
            e.Property(p => p.Answer1).HasMaxLength(300);
            e.Property(p => p.Answer2).HasMaxLength(300);
            e.Property(p => p.Answer3).HasMaxLength(300);
        });

        builder.Entity<Swipe>(e => e.HasIndex(s => new { s.FromUserId, s.ToUserId }).IsUnique());
        builder.Entity<Match>(e => e.HasIndex(m => new { m.UserAId, m.UserBId }).IsUnique());
        builder.Entity<Message>(e =>
        {
            e.Property(m => m.Body).HasMaxLength(1000);
            e.HasIndex(m => new { m.MatchId, m.SentAt });
        });
        builder.Entity<Block>(e => e.HasIndex(b => new { b.BlockerId, b.BlockedId }).IsUnique());
        builder.Entity<Report>(e => e.Property(r => r.Reason).HasMaxLength(500));
    }
}
