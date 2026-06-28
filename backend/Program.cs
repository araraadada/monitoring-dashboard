using Microsoft.EntityFrameworkCore;
using MonitoringDashboard.Data;
using MonitoringDashboard.Hubs;
using MonitoringDashboard.Services;

var builder = WebApplication.CreateBuilder(args);

// Database
builder.Services.AddDbContext<AppDbContext>(options =>
    options.UseMySql(builder.Configuration.GetConnectionString("DefaultConnection"), 
        ServerVersion.AutoDetect(builder.Configuration.GetConnectionString("DefaultConnection"))));

// Controllers & SignalR
builder.Services.AddControllers();
builder.Services.AddSignalR();

// CORS — allow Next.js frontend
builder.Services.AddCors(options =>
{
    options.AddPolicy("Frontend", policy =>
    {
        policy.WithOrigins(
                builder.Configuration["FrontendUrl"] ?? "http://localhost:3000",
                "http://localhost:3001")
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials();
    });
});

// Services
builder.Services.AddScoped<TaskNotificationService>();

var app = builder.Build();

// Middleware pipeline
app.UseCors("Frontend");
app.MapControllers();
app.MapHub<TaskHub>("/hubs/task");

app.Run();
