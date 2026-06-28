# Monitoring Dashboard Project

## Task ID: 1002
## Current Status: Coding
## Assigned To: PLATO
## Next Phase: QA (FRIDAY)

## Project Requirements

### Backend (.NET 8 C# API)
1. Connect to MSSQL database `SaaS_Monitor`
2. Read/write to `TaskLog` table
3. Endpoints:
   - `GET /api/tasklog` - Get all task entries
   - `GET /api/tasklog/{id}` - Get specific task
   - `POST /api/tasklog` - Create new task
   - `PUT /api/tasklog/{id}` - Update task status
   - `GET /api/tasklog/agents/{agent}` - Get tasks by agent
4. Real-time updates via SignalR or polling
5. CORS enabled for frontend

### Frontend (Next.js 15)
1. Dashboard showing TaskLog table
2. Real-time updates (polling every 10 seconds)
3. Filter by agent, status
4. Add new tasks
5. Update task status
6. Clean, professional UI

### Database Schema (Existing)
- `Id` (int, primary key)
- `AgentName` (nvarchar) - PLATO, FRIDAY, VERONICA
- `TaskDescription` (nvarchar)
- `Status` (nvarchar) - Pending, Coding, QA, Publishing, Done, Failed
- `CreatedAt` (datetime2)
- `UpdatedAt` (datetime2)

## Workflow
1. PLATO codes backend and frontend
2. FRIDAY tests functionality
3. VERONICA deploys to production
4. Status tracked in TaskLog table

## Current Task
PLATO is working on initial backend setup and frontend structure.