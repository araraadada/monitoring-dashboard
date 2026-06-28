export interface TaskLog {
  taskId: number;
  taskName: string;
  description: string | null;
  assignedTo: string | null;
  status: string;
  createdAt: string;
  updatedAt: string | null;
  completedAt: string | null;
  progress: number;
  priority: string | null;
}
