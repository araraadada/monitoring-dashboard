using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using MonitoringDashboard.Data;
using MonitoringDashboard.Models;
using MonitoringDashboard.Services;

namespace MonitoringDashboard.Controllers;

[ApiController]
[Route("api/[controller]")]
public class TaskLogController : ControllerBase
{
    private readonly AppDbContext _context;
    private readonly TaskNotificationService _notificationService;

    public TaskLogController(AppDbContext context, TaskNotificationService notificationService)
    {
        _context = context;
        _notificationService = notificationService;
    }

    // GET: api/tasklog
    [HttpGet]
    public async Task<ActionResult<IEnumerable<TaskLog>>> GetTasks(
        [FromQuery] string? status = null,
        [FromQuery] string? assignedTo = null)
    {
        var query = _context.TaskLogs.AsQueryable();

        if (!string.IsNullOrEmpty(status))
            query = query.Where(t => t.Status == status);
        if (!string.IsNullOrEmpty(assignedTo))
            query = query.Where(t => t.AssignedTo == assignedTo);

        return await query.OrderByDescending(t => t.UpdatedAt ?? t.CreatedAt)
                          .ToListAsync();
    }

    // GET: api/tasklog/5
    [HttpGet("{id}")]
    public async Task<ActionResult<TaskLog>> GetTask(int id)
    {
        var task = await _context.TaskLogs.FindAsync(id);
        return task is null ? NotFound() : Ok(task);
    }

    // POST: api/tasklog
    [HttpPost]
    public async Task<ActionResult<TaskLog>> CreateTask(TaskLog task)
    {
        task.CreatedAt = DateTime.UtcNow;
        task.Status ??= "Pending";

        _context.TaskLogs.Add(task);
        await _context.SaveChangesAsync();

        await _notificationService.NotifyTaskCreated(task);

        return CreatedAtAction(nameof(GetTask), new { id = task.TaskId }, task);
    }

    // PATCH: api/tasklog/5
    // General PATCH endpoint for updating any task fields
    [HttpPatch("{id}")]
    public async Task<IActionResult> PatchTask(int id, [FromBody] TaskUpdateRequest request)
    {
        var task = await _context.TaskLogs.FindAsync(id);
        if (task is null) return NotFound();

        // Update only provided fields
        if (request.Status != null)
        {
            task.Status = request.Status;
            if (request.Status == "Done" || request.Status == "Completed")
                task.CompletedAt = DateTime.UtcNow;
        }

        if (request.Progress.HasValue)
            task.Progress = Math.Clamp(request.Progress.Value, 0, 100);

        if (request.AssignedTo != null)
            task.AssignedTo = request.AssignedTo;

        if (request.Priority != null)
        {
            // Validate priority value
            if (request.Priority != "P0" && request.Priority != "P1" && request.Priority != "P2")
                return BadRequest(new { message = "Priority must be P0, P1, or P2" });
            task.Priority = request.Priority;
        }

        if (request.Description != null)
            task.Description = request.Description;

        if (request.Notes != null)
            task.Description = request.Notes; // Notes maps to Description

        task.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        // Send notifications for significant changes
        if (request.Status != null)
            await _notificationService.NotifyStatusChanged(id, request.Status, task.AssignedTo);
        if (request.AssignedTo != null)
            await _notificationService.NotifyTaskAssigned(id, request.AssignedTo);

        return Ok(task);
    }

    // PATCH: api/tasklog/5/progress
    [HttpPatch("{id}/progress")]
    public async Task<IActionResult> UpdateProgress(int id, [FromBody] ProgressRequest request)
    {
        var task = await _context.TaskLogs.FindAsync(id);
        if (task is null) return NotFound();

        task.Progress = Math.Clamp(request.Progress, 0, 100);
        task.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        return Ok(task);
    }

    // PUT: api/tasklog/5/assign
    [HttpPut("{id}/assign")]
    public async Task<IActionResult> AssignTask(int id, [FromBody] string assignedTo)
    {
        var task = await _context.TaskLogs.FindAsync(id);
        if (task is null) return NotFound();

        task.AssignedTo = assignedTo;
        task.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        await _notificationService.NotifyTaskAssigned(id, assignedTo);

        return Ok(task);
    }

    // PUT: api/tasklog/5/status (legacy, kept for backward compatibility)
    [HttpPut("{id}/status")]
    public async Task<IActionResult> UpdateStatus(int id, [FromBody] string status)
    {
        var task = await _context.TaskLogs.FindAsync(id);
        if (task is null) return NotFound();

        task.Status = status;
        task.UpdatedAt = DateTime.UtcNow;

        if (status == "Done" || status == "Completed")
            task.CompletedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        await _notificationService.NotifyStatusChanged(id, status, task.AssignedTo);

        return Ok(task);
    }

    // PATCH: api/tasklog/5/status
    // Updates the task status via JSON body { "status": "Done" }
    [HttpPatch("{id}/status")]
    public async Task<IActionResult> PatchStatus(int id, [FromBody] StatusRequest request)
    {
        var task = await _context.TaskLogs.FindAsync(id);
        if (task is null) return NotFound();

        task.Status = request.Status;
        task.UpdatedAt = DateTime.UtcNow;

        if (request.Status == "Done" || request.Status == "Completed")
            task.CompletedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        await _notificationService.NotifyStatusChanged(id, request.Status, task.AssignedTo);

        return Ok(task);
    }

    // DELETE: api/tasklog/5
    [HttpDelete("{id}")]
    public async Task<IActionResult> DeleteTask(int id)
    {
        var task = await _context.TaskLogs.FindAsync(id);
        if (task is null) return NotFound();

        _context.TaskLogs.Remove(task);
        await _context.SaveChangesAsync();

        await _notificationService.NotifyTaskDeleted(id);

        return NoContent();
    }

    // GET: api/tasklog/stats
    [HttpGet("stats")]
    public async Task<ActionResult<object>> GetStats()
    {
        var tasks = await _context.TaskLogs.ToListAsync();

        return new
        {
            Total = tasks.Count,
            Pending = tasks.Count(t => t.Status == "Pending"),
            Coding = tasks.Count(t => t.Status == "Coding"),
            QA = tasks.Count(t => t.Status == "QA"),
            Publishing = tasks.Count(t => t.Status == "Publishing"),
            Done = tasks.Count(t => t.Status == "Done" || t.Status == "Completed"),
            RecentTasks = tasks.OrderByDescending(t => t.UpdatedAt ?? t.CreatedAt)
                               .Take(10)
                               .Select(t => new
                               {
                                   t.TaskId,
                                   t.TaskName,
                                   t.Status,
                                   t.AssignedTo,
                                   LastUpdated = t.UpdatedAt ?? t.CreatedAt
                               })
        };
    }
}

public class ProgressRequest
{
    public int Progress { get; set; }
}

public class StatusRequest
{
    public string Status { get; set; } = string.Empty;
}

public class TaskUpdateRequest
{
    public string? Status { get; set; }
    public int? Progress { get; set; }
    public string? AssignedTo { get; set; }
    public string? Priority { get; set; }
    public string? Description { get; set; }
    public string? Notes { get; set; } // Alias for Description
}
