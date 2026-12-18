import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { WidgetErrorBoundary } from '@/src/widgets/core/WidgetErrorBoundary';
import { backupRepo } from '@/src/database/repositories';
import { useAppStore } from '@/src/stores/appStore';
import * as dbModule from '@/src/database/db';
import App from '@/src/App';

describe('DevSpace Application Integration', () => {
  beforeEach(async () => {
    localStorage.clear();
    await backupRepo.clearAllLocalData(true);
    useAppStore.setState({ initialized: false, initializing: false, initError: null });
    vi.restoreAllMocks();
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('Offline in test'));
  });

  it('boots into My Space with onboarding banner, workspace switching, and Command Palette shortcut', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Development/i })).toBeInTheDocument();
    });

    // Welcome onboarding banner is shown on first run and can be dismissed
    expect(screen.getByText(/Welcome to DevSpace/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Dismiss/i }));
    await waitFor(() => {
      expect(screen.queryByText(/Welcome to DevSpace/i)).not.toBeInTheDocument();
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

  it('shows recovery UI when IndexedDB initialization fails instead of hanging', async () => {
    vi.spyOn(dbModule, 'verifyDatabaseAvailable').mockRejectedValueOnce(
      new Error('IndexedDB blocked by browser storage policy'),
    );

    render(<App />);

    await waitFor(() => {
      expect(screen.getByText(/Unable to initialize local workspace/i)).toBeInTheDocument();
    });
    expect(screen.getByText(/IndexedDB blocked by browser storage policy/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Retry Initialization/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Reset Local Database/i })).toBeInTheDocument();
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
