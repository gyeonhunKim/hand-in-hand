namespace HandInHand.Data;

public enum Gender { Woman = 1, Man = 2, NonBinary = 3 }

/// <summary>Who a member wants to see in Discover.</summary>
public enum ShowMe { Women = 1, Men = 2, Everyone = 3 }

/// <summary>
/// How much two matched people can see of each other.
/// Words first, hands next, faces last.
/// </summary>
public enum RevealStage { Words = 1, Hands = 2, Faces = 3 }

public enum PhotoKind { Hand, Face }

public class Profile
{
    public const int MinAge = 18;

    public static readonly string[] Prompts =
    [
        "What makes you lose track of time?",
        "What does a perfect Sunday look like for you?",
        "What is something you believe that most people don't?",
    ];

    public string UserId { get; set; } = "";
    public string DisplayName { get; set; } = "";
    public int BirthYear { get; set; }
    public Gender Gender { get; set; }
    public ShowMe ShowMe { get; set; } = ShowMe.Everyone;
    public string Country { get; set; } = "";
    public string City { get; set; } = "";
    public string About { get; set; } = "";
    public string Answer1 { get; set; } = "";
    public string Answer2 { get; set; } = "";
    public string Answer3 { get; set; } = "";

    /// <summary>File names inside the private photo folder (never under wwwroot).</summary>
    public string? HandPhoto { get; set; }
    public string? FacePhoto { get; set; }

    public DateTime AgreedToTermsAt { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public int Age => DateTime.UtcNow.Year - BirthYear;

    /// <summary>A profile appears in Discover only when it has words and both photos.</summary>
    public bool IsComplete =>
        DisplayName.Length > 0 && BirthYear > 0 && Gender != 0 &&
        Answer1.Length > 0 && Answer2.Length > 0 && Answer3.Length > 0 &&
        HandPhoto is not null && FacePhoto is not null;

    public string? PhotoFile(PhotoKind kind) => kind == PhotoKind.Hand ? HandPhoto : FacePhoto;

    public bool WantsToSee(Gender other) => ShowMe switch
    {
        ShowMe.Women => other == Gender.Woman,
        ShowMe.Men => other == Gender.Man,
        _ => true,
    };
}

/// <summary>One member's decision about another in Discover.</summary>
public class Swipe
{
    public int Id { get; set; }
    public string FromUserId { get; set; } = "";
    public string ToUserId { get; set; } = "";
    public bool Liked { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Match
{
    public int Id { get; set; }

    /// <summary>UserAId is always the smaller id so a pair is stored once.</summary>
    public string UserAId { get; set; } = "";
    public string UserBId { get; set; } = "";

    public RevealStage Stage { get; set; } = RevealStage.Words;

    /// <summary>Each side's consent to move to the next stage.</summary>
    public bool AReadyForNext { get; set; }
    public bool BReadyForNext { get; set; }

    public bool Closed { get; set; }
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public List<Message> Messages { get; set; } = [];

    public bool Involves(string userId) => UserAId == userId || UserBId == userId;
    public string OtherOf(string userId) => UserAId == userId ? UserBId : UserAId;
    public bool IsReady(string userId) => UserAId == userId ? AReadyForNext : BReadyForNext;
}

public class Message
{
    public int Id { get; set; }
    public int MatchId { get; set; }
    public string SenderId { get; set; } = "";
    public string Body { get; set; } = "";
    public DateTime SentAt { get; set; } = DateTime.UtcNow;
}

public class Block
{
    public int Id { get; set; }
    public string BlockerId { get; set; } = "";
    public string BlockedId { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}

public class Report
{
    public int Id { get; set; }
    public string ReporterId { get; set; } = "";
    public string ReportedId { get; set; } = "";
    public string Reason { get; set; } = "";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
}
