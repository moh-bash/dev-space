import React, { useEffect, useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { taskRepo } from '@/src/database/repositories';
import { EmptyState } from '@/src/components/ui/Primitives';
import type { TaskItem, WidgetProps } from '@/src/types';

export interface TodoWidgetSettings extends Record<string, unknown> {
  showCompleted?: boolean;
}

export const TodoWidget: React.FC<WidgetProps<TodoWidgetSettings>> = ({ instance, settings }) => {
  const [tasks, setTasks] = useState<TaskItem[]>([]);
  const [draft, setDraft] = useState('');
  const [priority, setPriority] = useState<TaskItem['priority']>('medium');

  const showCompleted = settings.showCompleted ?? true;

  const loadTasks = async () => {
    const all = await taskRepo.list();
    setTasks(all);
  };

  useEffect(() => {
    void loadTasks();
  }, [instance.workspaceId]);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    await taskRepo.create({ title: draft, priority, workspaceId: instance.workspaceId });
    setDraft('');
    await loadTasks();
  };

  const handleToggle = async (id: string) => {
    await taskRepo.toggle(id);
    await loadTasks();
  };

  const handleDelete = async (id: string) => {
    await taskRepo.remove(id);
    await loadTasks();
  };

  const visibleTasks = showCompleted ? tasks : tasks.filter((t) => !t.completed);
  const remainingCount = tasks.filter((t) => !t.completed).length;

  return (
    <div className="flex h-full flex-col gap-3">
      <form onSubmit={handleAdd} className="flex items-center gap-1.5">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Add a task..."
          aria-label="New task title"
          className="h-8 min-w-0 flex-1 rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2.5 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-primary)] focus:outline-none"
        />
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value as TaskItem['priority'])}
          aria-label="Task priority"
          className="h-8 rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-1.5 text-xs text-[var(--text-secondary)] focus:outline-none"
        >
          <option value="high">High</option>
          <option value="medium">Med</option>
          <option value="low">Low</option>
        </select>
        <button
          type="submit"
          aria-label="Add task"
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-hover)] cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </form>

      <div className="flex items-center justify-between text-xs text-[var(--text-muted)] tabular-nums">
        <span>{remainingCount} open</span>
        <span>{tasks.length - remainingCount} completed</span>
      </div>

      {visibleTasks.length === 0 ? (
        <EmptyState title="No tasks yet" description="Add your first engineering task above." />
      ) : (
        <ul className="space-y-1.5 overflow-y-auto pr-1">
          {visibleTasks.map((task) => (
            <li
              key={task.id}
              className="group/item flex items-center justify-between gap-2 rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 px-2.5 py-2 hover:border-[var(--border-default)]"
            >
              <button
                type="button"
                onClick={() => void handleToggle(task.id)}
                className="flex min-w-0 flex-1 items-center gap-2.5 text-left cursor-pointer"
              >
                <span
                  className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border transition-colors ${
                    task.completed
                      ? 'border-[var(--status-success)] bg-[var(--status-success)] text-white'
                      : 'border-[var(--border-default)] bg-[var(--bg-main)]'
                  }`}
                >
                  {task.completed && <Check className="h-3 w-3" />}
                </span>
                <span
                  className={`truncate text-xs ${
                    task.completed
                      ? 'line-through text-[var(--text-muted)]'
                      : 'text-[var(--text-primary)]'
                  }`}
                >
                  {task.title}
                </span>
              </button>
              <div className="flex shrink-0 items-center gap-2">
                <span
                  className={`text-[11px] font-medium ${
                    task.priority === 'high'
                      ? 'text-[var(--status-warning)]'
                      : task.priority === 'medium'
                        ? 'text-[var(--text-secondary)]'
                        : 'text-[var(--text-muted)]'
                  }`}
                >
                  {task.priority}
                </span>
                <button
                  type="button"
                  onClick={() => void handleDelete(task.id)}
                  aria-label={`Delete ${task.title}`}
                  className="opacity-0 group-hover/item:opacity-100 text-[var(--text-muted)] hover:text-[var(--status-error)] cursor-pointer transition-opacity"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
