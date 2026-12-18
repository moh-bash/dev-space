import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { WidgetErrorBoundary } from '@/src/widgets/core/WidgetErrorBoundary';
import { backupRepo } from '@/src/database/repositories';
import App from '@/src/App';

describe('DevSpace Application Integration', () => {
  beforeEach(async () => {
    await backupRepo.clearAllLocalData(true);
    vi.restoreAllMocks();
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Offline in test'));
  });

  it('boots into My Space with seeded workspaces and responds to Command Palette shortcut', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Development/i })).toBeInTheDocument();
    });

    // Switch to Learning workspace
    fireEvent.click(screen.getByRole('button', { name: /Learning/i }));
    await waitFor(() => {
      expect(screen.getByText(/Learning Roadmaps/i)).toBeInTheDocument();
    });

    // Open Command Palette via Ctrl+K
    fireEvent.keyDown(window, { key: 'k', ctrlKey: true });
    await waitFor(() => {
      expect(
        screen.getByPlaceholderText(/Type a command, widget, workspace/i),
      ).toBeInTheDocument();
    });
  });

  it('isolates widget crashes with WidgetErrorBoundary without crashing the page', () => {
    const Boom: React.FC = () => {
      throw new Error('Simulated widget failure');
    };
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <div>
        <span>Dashboard Shell Alive</span>
        <WidgetErrorBoundary widgetName="Broken Widget">
          <Boom />
        </WidgetErrorBoundary>
      </div>,
    );

    expect(screen.getByText('Dashboard Shell Alive')).toBeInTheDocument();
    expect(screen.getByText(/Broken Widget encountered an issue/i)).toBeInTheDocument();
    spy.mockRestore();
  });
});
