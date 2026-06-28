using Microsoft.AspNetCore.SignalR;
using MonitoringDashboard.Hubs;

namespace MonitoringDashboard.Services;

public class TaskNotificationService
{
    private readonly IHubContext<TaskHub> _hubContext;

    public TaskNotificationService(IHubContext<TaskHub> hubContext)
    {
        _hubContext = hubContext;
    }

    public async Task NotifyTaskCreated(object task)
    {
        await _hubContext.Clients.Group("TaskSubscribers")
            .SendAsync("TaskCreated", task);
    }

    public async Task NotifyStatusChanged(int taskId, string newStatus, string? assignedTo)
    {
        await _hubContext.Clients.Group("TaskSubscribers")
            .SendAsync("StatusChanged", new
            {
                TaskId = taskId,
                Status = newStatus,
                AssignedTo = assignedTo,
                Timestamp = DateTime.UtcNow
            });
    }

    public async Task NotifyTaskAssigned(int taskId, string assignedTo)
    {
        await _hubContext.Clients.Group("TaskSubscribers")
            .SendAsync("TaskAssigned", new
            {
                TaskId = taskId,
                AssignedTo = assignedTo,
                Timestamp = DateTime.UtcNow
            });
    }

    public async Task NotifyTaskUpdated(object task)
    {
        await _hubContext.Clients.Group("TaskSubscribers")
            .SendAsync("TaskUpdated", task);
    }

    public async Task NotifyTaskDeleted(int taskId)
    {
        await _hubContext.Clients.Group("TaskSubscribers")
            .SendAsync("TaskDeleted", new
            {
                TaskId = taskId,
                Timestamp = DateTime.UtcNow
            });
    }
}
