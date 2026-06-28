using Microsoft.EntityFrameworkCore;
using MonitoringDashboard.Models;

namespace MonitoringDashboard.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<TaskLog> TaskLogs { get; set; }

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<TaskLog>(entity =>
        {
            entity.ToTable("TaskLog");
            entity.HasKey(e => e.TaskId);
            entity.Property(e => e.TaskName).HasColumnName("AgentName").IsRequired().HasMaxLength(255);
            entity.Property(e => e.Description).HasColumnName("TaskDescription");
            entity.Property(e => e.AssignedTo).HasColumnName("AssignedTo").HasMaxLength(50);
            entity.Property(e => e.Status).IsRequired().HasMaxLength(50);
            entity.Property(e => e.Progress).HasColumnName("Progress").HasDefaultValue(0);
            entity.Property(e => e.Priority).HasColumnName("Priority").HasMaxLength(10);
        });
    }
}
