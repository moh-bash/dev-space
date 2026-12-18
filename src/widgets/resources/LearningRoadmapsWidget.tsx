import React from 'react';
import { Check } from 'lucide-react';
import type { WidgetProps } from '@/src/types';

interface RoadmapSettings extends Record<string, unknown> {
  activeTrack?: 'frontend' | 'backend' | 'fullstack' | 'devops';
  completedSteps?: string[];
}

const TRACKS: Record<
  NonNullable<RoadmapSettings['activeTrack']>,
  { label: string; steps: Array<{ id: string; title: string; detail: string }> }
> = {
  fullstack: {
    label: 'Full-Stack',
    steps: [
      { id: 'fs-1', title: 'TypeScript Type System', detail: 'Generics, narrowing, strict mode' },
      { id: 'fs-2', title: 'React & State Architecture', detail: 'Hooks, query caching, local-first DB' },
      { id: 'fs-3', title: 'HTTP & REST Design', detail: 'Status codes, pagination, caching headers' },
      { id: 'fs-4', title: 'Relational & Indexed Data', detail: 'Schema migrations, indexing, transactions' },
      { id: 'fs-5', title: 'Automated Testing & CI', detail: 'Unit, integration, E2E verification' },
    ],
  },
  frontend: {
    label: 'Frontend',
    steps: [
      { id: 'fe-1', title: 'Semantic HTML & WCAG AA', detail: 'Keyboard nav, landmarks, contrast' },
      { id: 'fe-2', title: 'CSS Grid & Modern Layout', detail: 'Container queries, responsive grids' },
      { id: 'fe-3', title: 'React Rendering & Hooks', detail: 'Memoization, concurrent patterns' },
      { id: 'fe-4', title: 'PWA & Offline Storage', detail: 'Service workers, IndexedDB, Cache API' },
    ],
  },
  backend: {
    label: 'Backend',
    steps: [
      { id: 'be-1', title: 'API Auth & Security', detail: 'OAuth 2.0, CSRF, rate limiting' },
      { id: 'be-2', title: 'Database Query Tuning', detail: 'EXPLAIN plans, composite indexes' },
      { id: 'be-3', title: 'Queues & Background Jobs', detail: 'Retries, idempotency keys, DLQ' },
      { id: 'be-4', title: 'Observability & Tracing', detail: 'Structured logs, metrics, alerts' },
    ],
  },
  devops: {
    label: 'DevOps',
    steps: [
      { id: 'do-1', title: 'Linux & Shell Scripting', detail: 'Processes, systemd, networking tools' },
      { id: 'do-2', title: 'Containers & Multi-Stage Builds', detail: 'OCI images, distroless, Compose' },
      { id: 'do-3', title: 'CI/CD Pipelines', detail: 'Artifact caching, canary deploys' },
      { id: 'do-4', title: 'Infrastructure as Code', detail: 'Terraform modules, immutable state' },
    ],
  },
};

export const LearningRoadmapsWidget: React.FC<WidgetProps<RoadmapSettings>> = ({
  settings,
  onUpdateSettings,
}) => {
  const activeTrack = settings.activeTrack ?? 'fullstack';
  const completed = new Set(Array.isArray(settings.completedSteps) ? settings.completedSteps : []);
  const track = TRACKS[activeTrack] ?? TRACKS.fullstack;

  const toggleStep = (stepId: string) => {
    const next = new Set(completed);
    if (next.has(stepId)) next.delete(stepId);
    else next.add(stepId);
    onUpdateSettings({ completedSteps: Array.from(next) });
  };

  const doneCount = track.steps.filter((s) => completed.has(s.id)).length;

  return (
    <div className="flex h-full flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1 rounded-[var(--radius-control)] bg-[var(--bg-secondary)] p-0.5">
          {(Object.keys(TRACKS) as Array<keyof typeof TRACKS>).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => onUpdateSettings({ activeTrack: key })}
              className={`rounded px-2 py-1 text-xs font-medium cursor-pointer transition-colors ${
                activeTrack === key
                  ? 'bg-[var(--bg-card)] text-[var(--text-primary)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
              }`}
            >
              {TRACKS[key].label}
            </button>
          ))}
        </div>
        <span className="font-mono text-xs text-[var(--text-muted)] tabular-nums">
          {doneCount}/{track.steps.length}
        </span>
      </div>

      <div className="space-y-1.5 overflow-y-auto">
        {track.steps.map((step) => {
          const isDone = completed.has(step.id);
          return (
            <button
              key={step.id}
              type="button"
              onClick={() => toggleStep(step.id)}
              className="flex w-full items-start gap-2.5 rounded-[var(--radius-control)] border border-[var(--border-subtle)] bg-[var(--bg-secondary)]/60 p-2.5 text-left hover:border-[var(--border-default)] cursor-pointer"
            >
              <span
                className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                  isDone
                    ? 'border-[var(--status-success)] bg-[var(--status-success)] text-white'
                    : 'border-[var(--border-default)] bg-[var(--bg-main)]'
                }`}
              >
                {isDone && <Check className="h-3 w-3" />}
              </span>
              <div className="min-w-0">
                <p
                  className={`text-xs font-medium ${
                    isDone ? 'line-through text-[var(--text-muted)]' : 'text-[var(--text-primary)]'
                  }`}
                >
                  {step.title}
                </p>
                <p className="text-[11px] text-[var(--text-secondary)]">{step.detail}</p>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
