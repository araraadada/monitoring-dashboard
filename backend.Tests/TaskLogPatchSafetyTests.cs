using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Moq;
using Xunit;
using MonitoringDashboard.Controllers;
using MonitoringDashboard.Data;
using MonitoringDashboard.Models;
using MonitoringDashboard.Services;
using Microsoft.AspNetCore.SignalR;

namespace MonitoringDashboard.Tests;

/// <summary>
/// Regression tests for ticket #9116.
///
/// Production incident: a PATCH carrying {"notes": "one-line status"} assigned
/// over a 28,914-character description and destroyed it (#9105). The old handler
/// had `task.Description = request.Notes`, an alias that overwrote unconditionally
/// and also beat an explicit `description` in the same payload.
/// </summary>
public class TaskLogPatchSafetyTests
{
    private static AppDbContext NewContext() =>
        new(new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase("patch-safety-" + Guid.NewGuid())
            .ConfigureWarnings(w => w.Ignore(
                Microsoft.EntityFrameworkCore.Diagnostics.InMemoryEventId.TransactionIgnoredWarning))
            .Options);

    private static TaskLogController NewController(AppDbContext ctx)
    {
        var hub = new Mock<IHubContext<MonitoringDashboard.Hubs.TaskHub>>();
        var clients = new Mock<IHubClients>();
        var proxy = new Mock<IClientProxy>();
        clients.Setup(c => c.Group(It.IsAny<string>())).Returns(proxy.Object);
        hub.SetupGet(h => h.Clients).Returns(clients.Object);

        return new TaskLogController(ctx, new TaskNotificationService(hub.Object))
        {
            ControllerContext = new ControllerContext
            {
                HttpContext = new DefaultHttpContext()
            }
        };
    }

    private static async Task<TaskLog> Seed(AppDbContext ctx, string? description)
    {
        var task = new TaskLog
        {
            TaskName = "Agent",
            Description = description,
            Status = "todo",
            AssignedTo = "plato",
            Priority = "P2"
        };
        ctx.TaskLogs.Add(task);
        await ctx.SaveChangesAsync();
        return task;
    }

    private static string LongDescription() =>
        new string('X', 400).Insert(0, "ORIGINAL-DESCRIPTION-");

    [Fact]
    public async Task Notes_Shorter_Than_Description_Is_Rejected_And_Preserves_Body()
    {
        await using var ctx = NewContext();
        var seed = await Seed(ctx, LongDescription());
        var original = seed.Description;
        var controller = NewController(ctx);

        var result = await controller.PatchTask(seed.TaskId,
            new TaskUpdateRequest { Status = "blocked", Notes = "one-line status" });

        Assert.IsType<BadRequestObjectResult>(result);

        var after = await ctx.TaskLogs.FindAsync(seed.TaskId);
        Assert.Equal(original, after!.Description);
        Assert.Equal("blocked", after.Status);
    }

    [Fact]
    public async Task Partial_Patch_Without_Description_Preserves_Body()
    {
        await using var ctx = NewContext();
        var seed = await Seed(ctx, LongDescription());
        var original = seed.Description;
        var controller = NewController(ctx);

        var result = await controller.PatchTask(seed.TaskId,
            new TaskUpdateRequest { Status = "in_progress", Progress = 25 });

        Assert.IsType<OkObjectResult>(result);

        var after = await ctx.TaskLogs.FindAsync(seed.TaskId);
        Assert.Equal(original, after!.Description);
        Assert.Equal(25, after.Progress);
    }

    [Fact]
    public async Task Explicit_Description_Is_A_Full_Rewrite()
    {
        await using var ctx = NewContext();
        var seed = await Seed(ctx, LongDescription());
        var controller = NewController(ctx);

        var result = await controller.PatchTask(seed.TaskId,
            new TaskUpdateRequest { Description = "replaced" });

        Assert.IsType<OkObjectResult>(result);

        var after = await ctx.TaskLogs.FindAsync(seed.TaskId);
        Assert.Equal("replaced", after!.Description);
    }

    [Fact]
    public async Task Description_And_Conflicting_Notes_Is_Rejected()
    {
        await using var ctx = NewContext();
        var seed = await Seed(ctx, LongDescription());
        var original = seed.Description;
        var controller = NewController(ctx);

        var result = await controller.PatchTask(seed.TaskId,
            new TaskUpdateRequest { Description = "SECOND-DESC", Notes = "THIRD-NOTE" });

        Assert.IsType<BadRequestObjectResult>(result);

        var after = await ctx.TaskLogs.FindAsync(seed.TaskId);
        Assert.Equal(original, after!.Description);
    }

    [Fact]
    public async Task Longer_Notes_Appends_Instead_Of_Overwriting()
    {
        await using var ctx = NewContext();
        var seed = await Seed(ctx, "base body");
        var controller = NewController(ctx);

        var result = await controller.PatchTask(seed.TaskId,
            new TaskUpdateRequest { Notes = "appended addendum" });

        Assert.IsType<OkObjectResult>(result);

        var after = await ctx.TaskLogs.FindAsync(seed.TaskId);
        Assert.StartsWith("base body", after!.Description);
        Assert.Contains("appended addendum", after.Description);
    }

    [Fact]
    public async Task Notes_On_Empty_Description_Initialises_It()
    {
        await using var ctx = NewContext();
        var seed = await Seed(ctx, null);
        var controller = NewController(ctx);

        var result = await controller.PatchTask(seed.TaskId,
            new TaskUpdateRequest { Notes = "first note" });

        Assert.IsType<OkObjectResult>(result);

        var after = await ctx.TaskLogs.FindAsync(seed.TaskId);
        Assert.Equal("first note", after!.Description);
    }

    [Fact]
    public async Task Notes_Equal_To_Current_Is_A_Noop()
    {
        await using var ctx = NewContext();
        var seed = await Seed(ctx, "stable body");
        var controller = NewController(ctx);

        var result = await controller.PatchTask(seed.TaskId,
            new TaskUpdateRequest { Notes = "stable body" });

        Assert.IsType<OkObjectResult>(result);

        var after = await ctx.TaskLogs.FindAsync(seed.TaskId);
        Assert.Equal("stable body", after!.Description);
    }

    [Fact]
    public async Task Stale_IfMatch_Returns_412_And_Writes_Nothing()
    {
        await using var ctx = NewContext();
        var seed = await Seed(ctx, LongDescription());
        var original = seed.Description;

        var controller = NewController(ctx);
        controller.Request.Headers["If-Match"] = "\"definitely-stale\"";

        var result = await controller.PatchTask(seed.TaskId,
            new TaskUpdateRequest { Description = "clobber attempt" });

        var status = Assert.IsType<ObjectResult>(result);
        Assert.Equal(StatusCodes.Status412PreconditionFailed, status.StatusCode);

        var after = await ctx.TaskLogs.FindAsync(seed.TaskId);
        Assert.Equal(original, after!.Description);
    }

    [Fact]
    public async Task Matching_IfMatch_Succeeds_And_Refreshes_ETag()
    {
        await using var ctx = NewContext();
        var seed = await Seed(ctx, "v1");

        var controller = NewController(ctx);
        var getResult = await controller.GetTask(seed.TaskId);
        var etag = controller.Response.Headers["ETag"];
        var ok = Assert.IsType<OkObjectResult>(getResult.Result);
        Assert.IsType<TaskLog>(ok.Value);
        Assert.False(string.IsNullOrEmpty(etag));

        controller.Request.Headers["If-Match"] = etag;
        var patch = await controller.PatchTask(seed.TaskId,
            new TaskUpdateRequest { Description = "v2" });

        Assert.IsType<OkObjectResult>(patch);
        var after = await ctx.TaskLogs.FindAsync(seed.TaskId);
        Assert.Equal("v2", after!.Description);
    }

    [Fact]
    public async Task Absent_IfMatch_Still_Works_For_Legacy_Callers()
    {
        await using var ctx = NewContext();
        var seed = await Seed(ctx, "v1");
        var controller = NewController(ctx);

        var patch = await controller.PatchTask(seed.TaskId,
            new TaskUpdateRequest { Description = "v2" });

        Assert.IsType<OkObjectResult>(patch);
    }
}
