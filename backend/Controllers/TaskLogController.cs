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
        if (task is null) return NotFound();

        // Concurrency token. Callers read it here and echo it back as If-Match
        // on PATCH so a stale writer gets a 412 instead of silently winning.
        Response.Headers["ETag"] = BuildETag(task);
        return Ok(task);
    }

    private static string BuildETag(TaskLog task) =>
        "\"" + (task.UpdatedAt ?? task.CreatedAt).ToUniversalTime().Ticks + "\"";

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

        // Optimistic concurrency. If-Match is optional, so every existing caller
        // keeps working; callers that send it get protection against overwriting
        // a change they never saw.
        var ifMatch = Request.Headers["If-Match"].FirstOrDefault();
        if (!string.IsNullOrWhiteSpace(ifMatch))
        {
            var current = BuildETag(task);
            var isWildcard = ifMatch.Trim() == "*";
            if (!isWildcard && ifMatch.Trim() != current)
            {
                return StatusCode(StatusCodes.Status412PreconditionFailed, new
                {
                    message = "The task changed since you read it. Re-read and retry.",
                    currentETag = current
                });
            }
        }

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

        // Description handling.
        //
        // Historically `notes` was accepted as an alias that ASSIGNED over
        // Description (`task.Description = request.Notes`). Because PATCH requests
        // routinely carry {"notes": "one-line status"}, that silently destroyed
        // long descriptions: ticket #9105 lost 28,914 characters this way, and
        // `notes` also won over an explicit `description` in the same payload.
        //
        // `notes` is no longer an assignment target. It is only an APPEND gesture:
        //   - a no-op when it adds nothing
        //   - appended under a `---` separator when it carries new content
        //   - rejected (400) when it would rewrite an existing description
        // Never destructive, never a silent overwrite.
        if (request.Description != null && request.Notes != null &&
            request.Description != request.Notes)
        {
            return BadRequest(new
            {
                message = "Supply either 'description' or 'notes', not both.",
                detail = "'notes' is append-only for legacy callers. Use 'description' for a full rewrite."
            });
        }

        var incoming = request.Description ?? request.Notes;

        if (incoming != null)
        {
            var current = task.Description ?? string.Empty;

            // A caller that sends back what it read is a no-op, not an edit.
            if (incoming == current)
            {
                // nothing to persist
            }
            else if (request.Description != null)
            {
                // Explicit description = intentional full rewrite.
                task.Description = incoming;
            }
            else if (string.IsNullOrWhiteSpace(current))
            {
                task.Description = incoming;
            }
            else if (incoming.Trim().Length < current.Trim().Length)
            {
                // The #9105 shape: a short remark aimed at a long body.
                return BadRequest(new
                {
                    message = "Refusing to replace a longer description with a shorter 'notes' value.",
                    currentLength = current.Length,
                    incomingLength = incoming.Length,
                    detail = "Send the full text as 'description', or omit the field to leave it untouched."
                });
            }
            else if (!current.Contains(incoming.Trim()))
            {
                task.Description = current + "\n\n---\n\n" + incoming;
            }
        }

        task.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        Response.Headers["ETag"] = BuildETag(task);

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

    /// <summary>Full rewrite of the description. Only this field may shorten it.</summary>
    public string? Description { get; set; }

    /// <summary>
    /// Legacy append-only alias kept so existing callers do not break.
    /// It can never overwrite an existing description (see PatchTask).
    /// </summary>
    public string? Notes { get; set; }
}
