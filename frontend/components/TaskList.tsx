'use client';

import { useEffect, useState, useMemo } from 'react';
import { fetchTasks } from '@/services/api';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { TaskLog } from '@/services/types';
import {
  ArrowUpDown,
  ArrowUp,
  ArrowDown,
  RefreshCw,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Inbox,
  X,
  Calendar,
  User,
  Percent,
  Info,
} from 'lucide-react';

type SortField = 'taskId' | 'taskName' | 'status' | 'assignedTo' | 'updatedAt';
type SortDir = 'asc' | 'desc';

/* Status color mapping */
const statusColors: Record<string, string> = {
  Pending: '#f59e0b',
  Coding: '#3b82f6',
  QA: '#8b5cf6',
  Publishing: '#f97316',
  Done: '#22c55e',
  Completed: '#22c55e',
};

/* Priority color mapping */
const priorityColors: Record<string, string> = {
  P0: '#ef4444', // Red - Critical
  P1: '#f59e0b', // Yellow - High
  P2: '#3b82f6', // Blue - Normal
};

const agentColors: Record<string, string> = {
  Plato: '#22c55e',
  Friday: '#f59e0b',
  Veronica: '#ef4444',
  Jarvis: '#3b82f6',
  plato: '#22c55e',
  friday: '#f59e0b',
  veronica: '#ef4444',
  jarvis: '#3b82f6',
};

function AgentInitial({ name }: { name: string | null }) {
  if (!name) return null;
  const first = name.charAt(0).toUpperCase();
  const color = agentColors[name] || agentColors[name.toLowerCase()] || '#888';
  return (
    <div
      className="w-6 h-6 rounded-md flex items-center justify-center text-[10px] font-bold shrink-0"
      style={{
        background: `${color}15`,
        color,
        border: `1px solid ${color}25`,
      }}
      title={name}
    >
      {first}
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const color = statusColors[status] || '#888';
  return (
    <Badge
      variant="outline"
      className="text-[11px] font-medium border-none px-2.5 py-0.5 rounded-full"
      style={{
        background: `${color}12`,
        color,
      }}
    >
      {status}
    </Badge>
  );
}

function PriorityBadge({ priority }: { priority: string | null }) {
  if (!priority) return null;
  const color = priorityColors[priority] || '#888';
  return (
    <Badge
      variant="outline"
      className="text-[10px] font-bold border-none px-2 py-0.5 rounded"
      style={{
        background: `${color}15`,
        color,
        border: `1px solid ${color}30`,
      }}
    >
      {priority}
    </Badge>
  );
}

function SortIcon({ active, dir }: { active: boolean; dir: SortDir }) {
  if (!active) return <ArrowUpDown className="w-3 h-3 ml-1 opacity-30" />;
  return dir === 'asc'
    ? <ArrowUp className="w-3 h-3 ml-1 text-[#3b82f6]" />
    : <ArrowDown className="w-3 h-3 ml-1 text-[#3b82f6]" />;
}

/* Progress bar sub-component */
function ProgressBar({ value, size = 'sm' }: { value: number; size?: 'sm' | 'lg' }) {
  const height = size === 'lg' ? 8 : 5;
  const color = value >= 100 ? '#22c55e' : value >= 50 ? '#3b82f6' : '#f59e0b';
  return (
    <div className="flex items-center gap-2">
      <div
        className={`flex-1 rounded-full bg-[#222] overflow-hidden`}
        style={{ height: `${height}px` }}
      >
        <div
          className="h-full rounded-full transition-all duration-500"
          style={{
            width: `${Math.min(100, Math.max(0, value))}%`,
            background: `linear-gradient(90deg, ${color}60, ${color})`,
          }}
        />
      </div>
      <span className="text-[11px] font-mono text-[#888] shrink-0 w-8 text-right">
        {Math.round(value)}%
      </span>
    </div>
  );
}

/* Average progress across all tasks */
function computeOverallProgress(tasks: TaskLog[]): number {
  if (tasks.length === 0) return 0;
  // If any task has progress=0 we should still compute the average
  const total = tasks.reduce((sum, t) => sum + (t.progress ?? 0), 0);
  return Math.round(total / tasks.length);
}

/* Task Detail Dialog (modal overlay) */
function TaskDetailDialog({ task, onClose }: { task: TaskLog | null; onClose: () => void }) {
  if (!task) return null;

  const agentColor = agentColors[task.assignedTo || ''] || agentColors[task.assignedTo?.toLowerCase() || ''] || '#888';
  const statusColor = statusColors[task.status] || '#888';

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {/* Backdrop */}
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" />

      {/* Dialog Card */}
      <Card className="relative w-full max-w-md bg-[#111] border-[#333] shadow-2xl z-10">
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute top-3 right-3 w-7 h-7 flex items-center justify-center rounded-full hover:bg-white/10 text-[#666] hover:text-white transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <CardHeader className="pb-3">
          <div className="flex items-center gap-2 mb-1">
            <StatusBadge status={task.status} />
            {task.priority && <PriorityBadge priority={task.priority} />}
            <span className="text-[11px] font-mono text-[#555]">#<span>{task.taskId}</span></span>
          </div>
          <CardTitle className="text-lg text-white">{task.taskName}</CardTitle>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Description */}
          {task.description && (
            <div className="flex items-start gap-2">
              <Info className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#555]" />
              <p className="text-sm text-[#aaa] leading-relaxed">{task.description}</p>
            </div>
          )}

          {/* Assigned To */}
          <div className="flex items-center gap-2">
            <User className="w-3.5 h-3.5 shrink-0 text-[#555]" />
            {task.assignedTo ? (
              <div className="flex items-center gap-1.5">
                <AgentInitial name={task.assignedTo} />
                <span className="text-sm text-white">{task.assignedTo}</span>
              </div>
            ) : (
              <span className="text-sm text-[#555]">Unassigned</span>
            )}
          </div>

          {/* Progress */}
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <Percent className="w-3.5 h-3.5 shrink-0 text-[#555]" />
              <span className="text-xs font-medium text-[#888]">Progress</span>
            </div>
            <ProgressBar value={task.progress ?? 0} size="lg" />
          </div>

          {/* Dates */}
          <div className="flex items-center justify-between pt-2 border-t border-[#222]">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-3 h-3 text-[#555]" />
              <span className="text-[11px] text-[#666]">
                Created {new Date(task.createdAt).toLocaleDateString('en-US', {
                  month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit',
                })}
              </span>
            </div>
            {task.updatedAt && (
              <div className="flex items-center gap-1.5">
                <Calendar className="w-3 h-3 text-[#555]" />
                <span className="text-[11px] text-[#666]">
                  Updated {new Date(task.updatedAt).toLocaleDateString('en-US', {
                    month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
                  })}
                </span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function TaskList() {
  const [tasks, setTasks] = useState<TaskLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('');
  const [sortField, setSortField] = useState<SortField>('updatedAt');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [page, setPage] = useState(1);
  const [selectedTask, setSelectedTask] = useState<TaskLog | null>(null);
  const perPage = 8;

  useEffect(() => {
    loadTasks();
  }, [filter]);

  async function loadTasks() {
    try {
      setLoading(true);
      setPage(1);
      const data = await fetchTasks(filter || undefined);
      setTasks(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }

  function handleSort(field: SortField) {
    setSortDir(prev => (sortField === field && prev === 'asc' ? 'desc' : 'asc'));
    setSortField(field);
  }

  const sorted = useMemo(() => {
    return [...tasks].sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case 'taskId': cmp = a.taskId - b.taskId; break;
        case 'taskName': cmp = (a.taskName || '').localeCompare(b.taskName || ''); break;
        case 'status': cmp = (a.status || '').localeCompare(b.status || ''); break;
        case 'assignedTo': cmp = (a.assignedTo || '').localeCompare(b.assignedTo || ''); break;
        case 'updatedAt':
          cmp = new Date(a.updatedAt ?? a.createdAt).getTime() - new Date(b.updatedAt ?? b.createdAt).getTime();
          break;
      }
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [tasks, sortField, sortDir]);

  const totalPages = Math.ceil(sorted.length / perPage);
  const paginated = useMemo(() => {
    const s = (page - 1) * perPage;
    return sorted.slice(s, s + perPage);
  }, [sorted, page, perPage]);

  const overallProgress = useMemo(() => computeOverallProgress(tasks), [tasks]);

  /* Loading state */
  if (loading) {
    return (
      <div className="rounded-lg border border-[#222] overflow-hidden animate-pulse">
        {[...Array(5)].map((_, i) => (
          <div key={i} className="p-4" style={i < 4 ? { borderBottom: '1px solid #222' } : {}}>
            <div className="h-4 bg-[#222] rounded w-48 mb-2" />
            <div className="h-3 bg-[#222] rounded w-64" />
          </div>
        ))}
      </div>
    );
  }

  /* Error state */
  if (error) {
    return (
      <div className="rounded-lg border border-[#ef4444]/20 bg-[#ef4444]/5 p-4 flex items-start gap-3">
        <AlertCircle className="w-5 h-5 text-[#ef4444] shrink-0" />
        <div>
          <p className="text-sm font-medium text-[#ef4444]">{error}</p>
          <button
            onClick={loadTasks}
            className="mt-1 text-xs text-[#888] underline hover:text-white transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="rounded-lg border border-[#222] overflow-hidden">
        {/* Filter bar — always visible */}
        <div className="px-4 py-3 flex items-center gap-3 border-b border-[#222] flex-wrap">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium text-[#888]">Tasks</span>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#3b82f6]/10 text-[#3b82f6]">
              {tasks.length}
            </span>
          </div>

          <div className="flex items-center gap-1 flex-wrap">
            {['', 'Pending', 'Coding', 'QA', 'Publishing', 'Done'].map((s) => {
              const active = filter === s;
              const color = s ? statusColors[s] : '#888';
              return (
                <button
                  key={s || 'all'}
                  onClick={() => setFilter(s)}
                  className="text-[11px] font-medium px-2.5 py-1 rounded-md transition-colors"
                  style={{
                    background: active ? `${color}12` : 'transparent',
                    color: active ? color : '#888',
                  }}
                >
                  {s || 'All'}
                </button>
              );
            })}
          </div>

          <button
            onClick={loadTasks}
            className="ml-auto text-[11px] text-[#888] hover:text-white transition-colors flex items-center gap-1"
          >
            <RefreshCw className="w-3 h-3" />
            Refresh
          </button>
        </div>

        {/* Empty state */}
        {!sorted.length ? (
          <div className="py-16 text-center">
            <Inbox className="w-10 h-10 mx-auto mb-3 text-[#555]" />
            <p className="text-sm font-medium text-[#888]">No tasks yet</p>
            <p className="text-xs mt-1 text-[#555]">Create a task to get started</p>
          </div>
        ) : (
        <>
        {/* Overall Progress Bar */}
        {tasks.length > 0 && (
          <div className="px-4 py-3 border-b border-[#222] bg-white/[0.01]">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-medium text-[#888]">Overall Progress</span>
              <span className="text-xs font-mono text-white font-semibold">{overallProgress}%</span>
            </div>
            <div className="w-full h-2 rounded-full bg-[#222] overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${overallProgress}%`,
                  background: `linear-gradient(90deg, #f59e0b80, #3b82f6, #22c55e)`,
                }}
              />
            </div>
          </div>
        )}

        {/* Table header (desktop) */}
        <div className="hidden md:grid grid-cols-12 gap-3 px-4 py-2 text-[11px] font-medium text-[#555] uppercase tracking-wider border-b border-[#222]">
          {(['taskId', 'taskName', 'status', 'assignedTo', 'updatedAt'] as const).map((field) => {
            const labels: Record<string, string> = {
              taskId: 'ID',
              taskName: 'Task',
              status: 'Status',
              assignedTo: 'Assigned',
              updatedAt: 'Updated',
            };
            return (
              <button
                key={field}
                onClick={() => handleSort(field)}
                className={`col-span-${field === 'taskName' ? '3' : field === 'updatedAt' ? '2' : '2'} text-left flex items-center hover:text-white transition-colors`}
              >
                {labels[field]}
                <SortIcon active={sortField === field} dir={sortDir} />
              </button>
            );
          })}
          <div className="col-span-2 text-right">Progress</div>
        </div>

        {/* Rows */}
        {paginated.map((task) => {
          const color = statusColors[task.status] || '#888';
          return (
            <div
              key={task.taskId}
              className="group border-b border-[#222] last:border-b-0 hover:bg-white/[0.03] transition-colors cursor-pointer"
              onClick={() => setSelectedTask(task)}
            >
              {/* Desktop row */}
              <div className="hidden md:grid grid-cols-12 gap-3 px-4 py-3 items-center">
                <div className="col-span-2">
                  <span className="text-xs font-mono text-[#888]">
                    <span className="opacity-40">#</span>{task.taskId}
                  </span>
                </div>

                <div className="col-span-3 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="w-1 h-1 rounded-full shrink-0" style={{ background: color }} />
                    <span className="text-sm font-medium text-white truncate">
                      {task.taskName}
                    </span>
                  </div>
                  {task.description && (
                    <div className="text-[11px] text-[#555] truncate mt-0.5 ml-3">
                      {task.description}
                    </div>
                  )}
                </div>

                <div className="col-span-2 flex items-center gap-1.5">
                  <StatusBadge status={task.status} />
                  {task.priority && <PriorityBadge priority={task.priority} />}
                </div>

                <div className="col-span-2">
                  {task.assignedTo ? (
                    <div className="flex items-center gap-1.5">
                      <AgentInitial name={task.assignedTo} />
                      <span className="text-xs text-[#888]">{task.assignedTo}</span>
                    </div>
                  ) : (
                    <span className="text-xs text-[#555]">—</span>
                  )}
                </div>

                <div className="col-span-1">
                  <span className="text-[10px] font-mono text-[#555]">
                    {new Date(task.updatedAt ?? task.createdAt).toLocaleDateString('en-US', {
                      month: 'short', day: 'numeric',
                    })}
                  </span>
                </div>

                <div className="col-span-2">
                  <ProgressBar value={task.progress ?? 0} />
                </div>
              </div>

              {/* Mobile row */}
              <div className="md:hidden p-4">
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <span className="w-1.5 h-1.5 rounded-full shrink-0 mt-0.5" style={{ background: color }} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-mono text-[#555]">#{task.taskId}</span>
                        <span className="text-sm font-medium text-white truncate">{task.taskName}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <StatusBadge status={task.status} />
                    {task.priority && <PriorityBadge priority={task.priority} />}
                  </div>
                </div>
                {task.description && (
                  <p className="text-xs text-[#555] mb-2 ml-3.5">{task.description}</p>
                )}
                <div className="ml-3.5">
                  <ProgressBar value={task.progress ?? 0} />
                </div>
                <div className="flex items-center justify-between ml-3.5 mt-1.5">
                  <div className="flex items-center gap-2 text-xs text-[#555]">
                    {task.assignedTo && <AgentInitial name={task.assignedTo} />}
                    <span>{new Date(task.updatedAt ?? task.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="px-4 py-3 flex items-center justify-between border-t border-[#222]">
            <span className="text-[11px] font-mono text-[#555]">
              Page {page} / {totalPages}
              <span className="ml-2 opacity-40">· {sorted.length} total</span>
            </span>
            <div className="flex gap-1.5">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="text-[11px] px-2 py-1 rounded text-[#888] hover:text-white disabled:opacity-20 disabled:cursor-not-allowed transition-colors flex items-center gap-1"
              >
                <ChevronLeft className="w-3 h-3" />
                Prev
              </button>
              <button
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="text-[11px] px-2 py-1 rounded text-[#888] hover:text-white disabled:opacity-20 disabled:cursor-not-allowed transition-colors flex items-center gap-1"
              >
                Next
                <ChevronRight className="w-3 h-3" />
              </button>
            </div>
          </div>
        )}
        </>
        )}
      </div>

      {/* Task Detail Dialog */}
      <TaskDetailDialog task={selectedTask} onClose={() => setSelectedTask(null)} />
    </>
  );
}
