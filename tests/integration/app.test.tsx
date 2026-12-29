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

  it('boots into the Start Page with hero, search bar, Quick Access, Customize drawer, workspace switching, and Command Palette', async () => {
    render(<App />);

    await waitFor(() => {
      expect(screen.getByRole('search', { name: /Web search/i })).toBeInTheDocument();
    });

    // Verify NO traditional top page navbar exists outside <main>; floating start-page dock is used instead
    const headersOutsideMain = Array.from(document.querySelectorAll('header')).filter(
      (el) => !el.closest('main'),
    );
    expect(headersOutsideMain).toHaveLength(0);
    expect(screen.getByRole('navigation', { name: /Start page dock/i })).toBeInTheDocument();

    // Quick Access default developer shortcuts render
    expect(screen.getByText('GitHub')).toBeInTheDocument();
    expect(screen.getByText('Vercel')).toBeInTheDocument();
    expect(screen.getByText('MDN')).toBeInTheDocument();

    // Subtle tip banner can be dismissed
    expect(screen.getByText(/upload a local wallpaper/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Dismiss/i }));
    await waitFor(() => {
      expect(screen.queryByText(/upload a local wallpaper/i)).not.toBeInTheDocument();
    });

    // Open Customize Start Page drawer from floating corner control
    fireEvent.click(screen.getByRole('button', { name: /Customize start page/i }));
    await waitFor(() => {
      expect(screen.getByText('Customize Start Page')).toBeInTheDocument();
    });
    fireEvent.click(screen.getByRole('button', { name: /Close customize drawer/i }));

    // Switch language to Arabic and confirm RTL layout + Arabic dock label
    fireEvent.click(screen.getByRole('button', { name: /Switch to Arabic/i }));
    await waitFor(() => {
      expect(document.documentElement.dir).toBe('rtl');
      expect(document.documentElement.lang).toBe('ar');
      expect(screen.getByRole('button', { name: 'البداية' })).toBeInTheDocument();
    });

    // Switch back to English before checking English labels
    fireEvent.click(screen.getByRole('button', { name: /Switch to English/i }));
    await waitFor(() => {
      expect(document.documentElement.dir).toBe('ltr');
    });

    // Switch to Learning workspace in widgets section
    fireEvent.click(screen.getByRole('button', { name: /^Learning$/i }));
    await waitFor(() => {
      expect(screen.getByText(/Learning Roadmaps/i)).toBeInTheDocument();
    });

    // Press '/' focuses the start search bar without opening Command Palette
    const searchInput = screen.getByPlaceholderText(/Search Google/i);
    fireEvent.keyDown(window, { key: '/' });
    expect(document.activeElement).toBe(searchInput);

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
