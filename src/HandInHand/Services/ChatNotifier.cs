namespace HandInHand.Services;

/// <summary>
/// In-process signal so open chat screens refresh instantly when something
/// changes in a match (new message, reveal, unmatch). Fine for a single server.
/// </summary>
public class ChatNotifier
{
    public event Func<int, Task>? MatchChanged;

    public async Task NotifyAsync(int matchId)
    {
        if (MatchChanged is { } handlers)
            foreach (Func<int, Task> handler in handlers.GetInvocationList())
                try { await handler(matchId); } catch { /* a closed browser tab must not break others */ }
    }
}
