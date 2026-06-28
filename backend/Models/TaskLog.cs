using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace MonitoringDashboard.Models;

[Table("TaskLog")]
public class TaskLog
{
    [Key]
    [Column("Id")]
    public int TaskId { get; set; }

    [Column("AgentName")]
    [Required]
    [MaxLength(255)]
    public string TaskName { get; set; } = string.Empty;

    [Column("TaskDescription")]
    public string? Description { get; set; }

    [Column("AssignedTo")]
    [MaxLength(50)]
    public string? AssignedTo { get; set; }

    [Column("Status")]
    [Required]
    [MaxLength(50)]
    public string Status { get; set; } = "Pending";

    [Column("CreatedAt")]
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    [Column("UpdatedAt")]
    public DateTime? UpdatedAt { get; set; }

    [Column("CompletedAt")]
    public DateTime? CompletedAt { get; set; }

    [Column("Progress")]
    public int Progress { get; set; } = 0;

    [Column("Priority")]
    [MaxLength(10)]
    [RegularExpression("^(P0|P1|P2)$", ErrorMessage = "Priority must be P0, P1, or P2")]
    public string? Priority { get; set; }
}
