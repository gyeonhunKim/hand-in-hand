using System.Security.Claims;
using Microsoft.AspNetCore.Components;
using Microsoft.AspNetCore.Components.Authorization;

namespace HandInHand.Components;

/// <summary>Base for signed-in pages: resolves the current user's id once.</summary>
public abstract class UserPageBase : ComponentBase
{
    [CascadingParameter] private Task<AuthenticationState>? AuthState { get; set; }

    protected string UserId { get; private set; } = "";

    protected override async Task OnInitializedAsync()
    {
        var state = await AuthState!;
        UserId = state.User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "";
        await LoadAsync();
    }

    protected virtual Task LoadAsync() => Task.CompletedTask;
}
