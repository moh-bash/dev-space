import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { getPomodoroStorageKey, PomodoroWidget } from '@/src/widgets/productivity/PomodoroWidget';
import type { WidgetInstance } from '@/src/types';

const mockInstance: WidgetInstance = {
  id: 'wi_pomo_test',
  workspaceId: 'ws_development',
  widgetId: 'pomodoro-timer',
  order: 0,
  size: { w: 1, h: 1 },
  hidden: false,
  locked: false,
  settings: { focusMinutes: 25, breakMinutes: 5 },
  createdAt: 1000,
  updatedAt: 1000,
};

describe('PomodoroWidget Persistence & Countdown', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-01T10:00:00.000Z'));
    localStorage.clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('persists active countdown across unmount/remount using wall-clock timestamps', () => {
    const { unmount } = render(
      <PomodoroWidget
        instance={mockInstance}
        settings={{ focusMinutes: 25, breakMinutes: 5 }}
        isEditing={false}
        onUpdateSettings={() => {}}
        refreshSignal={0}
      />,
    );

    expect(screen.getByText('25:00')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Start timer' }));

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(screen.getByText('24:55')).toBeInTheDocument();

    // Unmount (e.g. user navigates to Developer Hub or reloads) and advance 10s
    unmount();
    act(() => {
      vi.advanceTimersByTime(10_000);
    });

    // Remount and verify wall-clock time continued counting accurately
    render(
      <PomodoroWidget
        instance={mockInstance}
        settings={{ focusMinutes: 25, breakMinutes: 5 }}
        isEditing={false}
        onUpdateSettings={() => {}}
        refreshSignal={0}
      />,
    );

    expect(screen.getByText('24:45')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pause timer' })).toBeInTheDocument();
  });

  it('completes focus phase when elapsed while unmounted and increments completed sessions', () => {
    localStorage.setItem(
      getPomodoroStorageKey(mockInstance.id),
      JSON.stringify({
        mode: 'focus',
        running: true,
        targetEndAt: Date.now() - 2000,
        remainingSeconds: 1,
        sessions: 2,
        focusMinutes: 25,
        breakMinutes: 5,
      }),
    );

    render(
      <PomodoroWidget
        instance={mockInstance}
        settings={{ focusMinutes: 25, breakMinutes: 5 }}
        isEditing={false}
        onUpdateSettings={() => {}}
        refreshSignal={0}
      />,
    );

    expect(screen.getByText('3 done')).toBeInTheDocument();
    expect(screen.getByText('05:00')).toBeInTheDocument();
  });
});
