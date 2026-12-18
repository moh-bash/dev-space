import React, { useEffect, useState } from 'react';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { goalRepo } from '@/src/database/repositories';
import { EmptyState } from '@/src/components/ui/Primitives';
import type { GoalItem, WidgetProps } from '@/src/types';

export const DailyGoalsWidget: React.FC<WidgetProps> = () => {
  const [goals, setGoals] = useState<GoalItem[]>([]);
  const [title, setTitle] = useState('');
  const [target, setTarget] = useState(3);

  const load = async () => {
    setGoals(await goalRepo.list());
  };

  useEffect(() => {
    void load();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await goalRepo.create({ title, targetCount: target });
    setTitle('');
    await load();
  };

  const handleStep = async (id: string, delta: number) => {
    await goalRepo.increment(id, delta);
    await load();
  };

  const handleDelete = async (id: string) => {
    await goalRepo.remove(id);
    await load();
  };

  return (
    <div className="flex h-full flex-col gap-2.5">
      <form onSubmit={handleCreate} className="flex items-center gap-1.5">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="New daily goal..."
          className="h-7 min-w-0 flex-1 rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none"
        />
        <input
          type="number"
          min={1}
          max={20}
          value={target}
          onChange={(e) => setTarget(Math.max(1, Number(e.target.value) || 1))}
          aria-label="Target count"
          className="h-7 w-12 rounded-[var(--radius-control)] border border-[var(--border-default)] bg-[var(--bg-secondary)] px-1.5 text-center font-mono text-xs text-[var(--text-primary)]"
        />
        <button
          type="submit"
          aria-label="Add daily goal"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-control)] bg-[var(--accent-primary)] text-white hover:bg-[var(--accent-hover)] cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
      </form>

      {goals.length === 0 ? (
        <EmptyState title="No daily goals" description="Track focus sessions, commits, or study blocks." />
      ) : (
        <div className="space-y-2 overflow-y-auto">
          {goals.map((g) => {
            const pct = Math.round((g.currentCount / Math.max(1, g.targetCount)) * 100);
            return (
              <div
                key={g.id}
                className="group/goal rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 p-2"
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`truncate text-xs font-medium ${
                      g.completed ? 'text-[var(--status-success)]' : 'text-[var(--text-primary)]'
                    }`}
                  >
                    {g.title}
                  </span>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() => void handleStep(g.id, -1)}
                      aria-label={`Decrement ${g.title}`}
                      className="rounded p-0.5 text-[var(--text-muted)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="font-mono text-xs text-[var(--text-secondary)] tabular-nums">
                      {g.currentCount}/{g.targetCount}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleStep(g.id, 1)}
                      aria-label={`Increment ${g.title}`}
                      className="rounded p-0.5 text-[var(--text-muted)] hover:bg-[var(--bg-card)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDelete(g.id)}
                      aria-label={`Remove ${g.title}`}
                      className="ml-1 opacity-0 group-hover/goal:opacity-100 text-[var(--text-muted)] hover:text-[var(--status-error)] cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </div>
                <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-[var(--bg-main)]">
                  <div
                    className="h-full transition-all duration-200"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: g.completed ? 'var(--status-success)' : 'var(--accent-primary)',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
