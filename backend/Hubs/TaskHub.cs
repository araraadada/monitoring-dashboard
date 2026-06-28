using Microsoft.AspNetCore.SignalR;

namespace MonitoringDashboard.Hubs;

public class TaskHub : Hub
{
    public async Task SubscribeToUpdates()
    {
        await Groups.AddToGroupAsync(Context.ConnectionId, "TaskSubscribers");
    }

    public async Task UnsubscribeFromUpdates()
    {
        await Groups.RemoveFromGroupAsync(Context.ConnectionId, "TaskSubscribers");
    }

    public override async Task OnConnectedAsync()
    {
        await base.OnConnectedAsync();
        await Clients.Caller.SendAsync("Connected", "Real-time updates available");
    }
}
