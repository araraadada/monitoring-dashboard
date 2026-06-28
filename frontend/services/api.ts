import { TaskLog } from './types';
import * as signalR from '@microsoft/signalr';

const API_BASE = '/api/tasklog';
const HUB_URL = '/hubs/task';

let connection: signalR.HubConnection | null = null;

// ── REST API ───────────────────────────────────────────────

export async function fetchTasks(status?: string, assignedTo?: string): Promise<TaskLog[]> {
  const params = new URLSearchParams();
  if (status) params.set('status', status);
  if (assignedTo) params.set('assignedTo', assignedTo);

  const res = await fetch(`${API_BASE}?${params.toString()}`);
  if (!res.ok) {
    let body = '';
    try { body = await res.text(); } catch { /* ignore */ }
    throw new Error(`Failed to fetch tasks: ${res.status} ${res.statusText} - ${body}`);
  }
  return res.json();
}

export async function fetchTask(id: number): Promise<TaskLog> {
  const res = await fetch(`${API_BASE}/${id}`);
  if (!res.ok) {
    let body = '';
    try { body = await res.text(); } catch { /* ignore */ }
    throw new Error(`Task ${id} not found: ${res.status} ${res.statusText} - ${body}`);
  }
  return res.json();
}

export async function createTask(task: Partial<TaskLog>): Promise<TaskLog> {
  const res = await fetch(API_BASE, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(task),
  });
  if (!res.ok) {
    let body = '';
    try { body = await res.text(); } catch { /* ignore */ }
    throw new Error(`Failed to create task: ${res.status} ${res.statusText} - ${body}`);
  }
  return res.json();
}

export async function updateTaskProgress(id: number, progress: number): Promise<TaskLog> {
  const res = await fetch(`${API_BASE}/${id}/progress`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ progress }),
  });
  if (!res.ok) {
    let body = '';
    try { body = await res.text(); } catch { /* ignore */ }
    throw new Error(`Failed to update progress for task ${id}: ${res.status} ${res.statusText} - ${body}`);
  }
  return res.json();
}

export async function assignTask(id: number, assignedTo: string): Promise<TaskLog> {
  const res = await fetch(`${API_BASE}/${id}/assign`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(assignedTo),
  });
  if (!res.ok) {
    let body = '';
    try { body = await res.text(); } catch { /* ignore */ }
    throw new Error(`Failed to assign task ${id}: ${res.status} ${res.statusText} - ${body}`);
  }
  return res.json();
}

export interface DashboardStats {
  total: number;
  pending: number;
  coding: number;
  qa: number;
  publishing: number;
  done: number;
  recentTasks: TaskLog[];
}

export async function fetchStats(): Promise<DashboardStats> {
  const res = await fetch(`${API_BASE}/stats`);
  if (!res.ok) {
    let body = '';
    try { body = await res.text(); } catch { /* ignore */ }
    throw new Error(`Failed to fetch stats: ${res.status} ${res.statusText} - ${body}`);
  }
  return res.json();
}

// ── SignalR Real-Time Updates ─────────────────────────────

export function connectToHub(
  onTaskCreated: (task: TaskLog) => void,
  onStatusChanged: (data: any) => void,
  onTaskAssigned: (data: any) => void,
): () => void {
  connection = new signalR.HubConnectionBuilder()
    .withUrl(HUB_URL)
    .withAutomaticReconnect()
    .build();

  connection.on('TaskCreated', onTaskCreated);
  connection.on('StatusChanged', onStatusChanged);
  connection.on('TaskAssigned', onTaskAssigned);
  connection.on('Connected', (msg: string) => console.log(msg));

  connection.start().catch(err => console.error('SignalR error:', err));

  // Return disconnect function
  return () => {
    connection?.stop();
    connection = null;
  };
}
