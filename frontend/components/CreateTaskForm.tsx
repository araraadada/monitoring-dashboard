'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import { createTask } from '@/services/api';
import { logError } from '@/lib/logger';
import { Loader2, Plus } from 'lucide-react';

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
}

export default function CreateTaskForm({ open, onOpenChange, onCreated }: Props) {
  const [taskName, setTaskName] = useState('');
  const [description, setDescription] = useState('');
  const [priority, setPriority] = useState<string | null>(null);
  // Always assigned to Jarvis with Pending status
  const assignedTo = 'Jarvis';
  const status = 'Pending';
  const progress = 0;
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    if (!taskName.trim()) return;
    try {
      setSubmitting(true);
      setError(null);
      await createTask({
        taskName: taskName.trim(),
        description: description.trim() || null,
        assignedTo,
        status,
        progress,
        priority,
      });
      reset();
      onOpenChange(false);
      onCreated();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to create task';
      logError('CreateTaskForm', `handleSubmit failed: ${msg}`, err);
      setError(msg);
    } finally {
      setSubmitting(false);
    }
  }

  function reset() {
    setTaskName('');
    setDescription('');
    setPriority(null);
    // assignedTo and status always reset to defaults
    setError(null);
  }

  return (
    <Dialog open={open} onOpenChange={(o) => { if (!o) { reset(); onOpenChange(false); } }}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>New Task</DialogTitle>
          <DialogDescription>
            Create a new task assigned to Jarvis.
          </DialogDescription>
        </DialogHeader>

        {error && (
          <div className="text-sm text-[#ef4444] bg-[#ef4444]/10 border border-[#ef4444]/20 rounded-md p-3">
            {error}
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-[#888] mb-1.5">
              Task Name <span className="text-[#ef4444]">*</span>
            </label>
            <Input
              value={taskName}
              onChange={(e) => setTaskName(e.target.value)}
              placeholder="e.g. Refactor auth module"
              autoFocus
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#888] mb-1.5">
              Description
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-md border border-[#222] bg-black px-3 py-2 text-sm text-white placeholder:text-[#555] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3b82f6] focus-visible:ring-offset-2 resize-none"
              rows={3}
              placeholder="What needs to be done..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[#888] mb-1.5">
              Priority
            </label>
            <Select value={priority || 'none'} onValueChange={(v) => setPriority(v === 'none' ? null : v)}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder="Select priority" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">None</SelectItem>
                <SelectItem value="P0">P0 - Critical</SelectItem>
                <SelectItem value="P1">P1 - High</SelectItem>
                <SelectItem value="P2">P2 - Normal</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="text-xs text-[#666] bg-white/[0.03] border border-[#222] rounded-md p-3 space-y-1">
            <p>Assigned to: <span className="text-[#3b82f6] font-medium">Jarvis</span></p>
            <p>Status: <span className="text-[#eab308] font-medium">Pending</span></p>
            <p>Progress: <span className="text-[#888]">0%</span></p>
            <p>Priority: <span className={priority ? "font-medium" : "text-[#888]"}>
              {priority ? `${priority} - ${priority === 'P0' ? 'Critical' : priority === 'P1' ? 'High' : 'Normal'}` : 'None'}
            </span></p>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => { reset(); onOpenChange(false); }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={submitting || !taskName.trim()}
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Creating...
              </>
            ) : (
              <>
                <Plus className="w-4 h-4 mr-2" />
                Create Task
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
