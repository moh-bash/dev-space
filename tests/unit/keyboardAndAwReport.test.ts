import { describe, expect, it } from 'vitest';
import {
  isCommandPaletteShortcut,
  isEditableTarget,
  isEscapeShortcut,
  isSearchFocusShortcut,
  isSettingsShortcut,
} from '../../src/lib/keyboard';
import {
  AW_POMODORO_BUCKET,
  buildAwCorsSnippet,
  buildAwWindowsPowerShellCommand,
  DEVSPACE_PRODUCTION_URL,
  getAwAllowedOrigins,
  buildFullActivityWatchReport,
  getAwDateRangeBounds,
} from '../../src/lib/activityWatch';
import {
  getCachedStartupAyah,
  getStartupAudioCacheId,
  STARTUP_AUDIO_PREFIX,
} from '../../src/lib/startupSound';

describe('keyboard shortcut helpers (English & Arabic layouts)', () => {
  it('matches Command Palette shortcut on English, Arabic, and physical KeyK', () => {
    expect(
      isCommandPaletteShortcut({ metaKey: false, ctrlKey: true, altKey: false, key: 'k', code: 'KeyK' }),
    ).toBe(true);
    expect(
      isCommandPaletteShortcut({ metaKey: true, ctrlKey: false, altKey: false, key: 'K', code: 'KeyK' }),
    ).toBe(true);
    // Arabic layout where K key emits 'ن'
    expect(
      isCommandPaletteShortcut({ metaKey: false, ctrlKey: true, altKey: false, key: 'ن', code: 'KeyK' }),
    ).toBe(true);
    // Fallback when code is empty but key is Arabic 'ن'
    expect(
      isCommandPaletteShortcut({ metaKey: false, ctrlKey: true, altKey: false, key: 'ن', code: '' }),
    ).toBe(true);
    // Rejects Alt+Ctrl+KeyK and plain k
    expect(
      isCommandPaletteShortcut({ metaKey: false, ctrlKey: true, altKey: true, key: 'ن', code: 'KeyK' }),
    ).toBe(false);
    expect(
      isCommandPaletteShortcut({ metaKey: false, ctrlKey: false, altKey: false, key: 'k', code: 'KeyK' }),
    ).toBe(false);
  });

  it('matches search focus shortcut on Slash, NumpadDivide, and literal / while ignoring Shift+/', () => {
    expect(
      isSearchFocusShortcut({ metaKey: false, ctrlKey: false, altKey: false, shiftKey: false, key: '/', code: 'Slash' }),
    ).toBe(true);
    // Arabic layout where Slash key emits 'ظ'
    expect(
      isSearchFocusShortcut({ metaKey: false, ctrlKey: false, altKey: false, shiftKey: false, key: 'ظ', code: 'Slash' }),
    ).toBe(true);
    expect(
      isSearchFocusShortcut({ metaKey: false, ctrlKey: false, altKey: false, shiftKey: false, key: '/', code: 'NumpadDivide' }),
    ).toBe(true);
    // Rejects Shift+Slash ('?' / '؟') and modified combos
    expect(
      isSearchFocusShortcut({ metaKey: false, ctrlKey: false, altKey: false, shiftKey: true, key: '؟', code: 'Slash' }),
    ).toBe(false);
    expect(
      isSearchFocusShortcut({ metaKey: false, ctrlKey: true, altKey: false, shiftKey: false, key: '/', code: 'Slash' }),
    ).toBe(false);
  });

  it('matches Settings shortcut on English Comma and Arabic و', () => {
    expect(
      isSettingsShortcut({ metaKey: false, ctrlKey: true, altKey: false, key: ',', code: 'Comma' }),
    ).toBe(true);
    expect(
      isSettingsShortcut({ metaKey: true, ctrlKey: false, altKey: false, key: 'و', code: 'Comma' }),
    ).toBe(true);
    expect(
      isSettingsShortcut({ metaKey: false, ctrlKey: true, altKey: false, key: 'و', code: '' }),
    ).toBe(true);
    expect(
      isSettingsShortcut({ metaKey: false, ctrlKey: true, altKey: true, key: ',', code: 'Comma' }),
    ).toBe(false);
    expect(
      isSettingsShortcut({ metaKey: false, ctrlKey: false, altKey: false, key: ',', code: 'Comma' }),
    ).toBe(false);
  });

  it('matches Escape shortcut across layouts', () => {
    expect(isEscapeShortcut({ key: 'Escape', code: 'Escape' })).toBe(true);
    expect(isEscapeShortcut({ key: '', code: 'Escape' })).toBe(true);
    expect(isEscapeShortcut({ key: 'Enter', code: 'Enter' })).toBe(false);
  });

  it('detects editable targets properly', () => {
    const input = document.createElement('input');
    const textarea = document.createElement('textarea');
    const div = document.createElement('div');
    const editableDiv = document.createElement('div');
    Object.defineProperty(editableDiv, 'isContentEditable', { value: true });

    expect(isEditableTarget(input)).toBe(true);
    expect(isEditableTarget(textarea)).toBe(true);
    expect(isEditableTarget(editableDiv)).toBe(true);
    expect(isEditableTarget(div)).toBe(false);
    expect(isEditableTarget(null)).toBe(false);
  });
});

describe('ActivityWatch full report builder', () => {
  it('computes range bounds accurately', () => {
    const now = new Date(2026, 5, 15, 14, 30, 0);
    const today = getAwDateRangeBounds('today', now);
    expect(today.start.getDate()).toBe(15);
    expect(today.end.getTime()).toBe(now.getTime());

    const yesterday = getAwDateRangeBounds('yesterday', now);
    expect(yesterday.start.getDate()).toBe(14);
    expect(yesterday.end.getDate()).toBe(14);

    const seven = getAwDateRangeBounds('7d', now);
    expect(seven.start.getDate()).toBe(9);
  });

  it('aggregates apps, titles, domains, AFK, Pomodoro, peak hour, daily stats, and timeline', () => {
    const start = new Date(2026, 5, 14, 0, 0, 0);
    const end = new Date(2026, 5, 15, 23, 59, 59);
    const day1 = new Date(2026, 5, 14, 10, 0, 0).toISOString();
    const day2Coding = new Date(2026, 5, 15, 11, 15, 0).toISOString();
    const day2Browser = new Date(2026, 5, 15, 11, 45, 0).toISOString();
    const day2Short = new Date(2026, 5, 15, 12, 0, 0).toISOString();

    const report = buildFullActivityWatchReport({
      range: '7d',
      start,
      end,
      windowEvents: [
        { timestamp: day1, duration: 1200, data: { app: 'Code', title: 'App.tsx - DevSpace' } },
        { timestamp: day2Coding, duration: 2400, data: { app: 'Code', title: 'App.tsx - DevSpace' } },
        { timestamp: day2Browser, duration: 600, data: { app: 'Chrome', title: 'GitHub - Pull Requests' } },
        { timestamp: day2Short, duration: 3, data: { app: 'Explorer', title: 'Downloads' } },
      ],
      webEvents: [
        { timestamp: day2Browser, duration: 400, data: { url: 'https://www.github.com/ActivityWatch' } },
        { timestamp: day2Browser, duration: 200, data: { url: 'chrome://settings' } },
      ],
      afkEvents: [
        { timestamp: day1, duration: 3000, data: { status: 'not-afk' } },
        { timestamp: day2Coding, duration: 900, data: { status: 'afk' } },
      ],
      pomodoroEvents: [
        { timestamp: day2Coding, duration: 1500, data: { app: 'DevSpace Pomodoro', title: 'Deep work' } },
        { timestamp: day1, duration: 1200, data: { app: 'DevSpace Pomodoro', title: 'Refactor' } },
      ],
      buckets: [
        { id: 'aw-watcher-window_win', type: 'currentwindow' },
        { id: AW_POMODORO_BUCKET, type: 'devspace.pomodoro' },
      ],
      serverInfo: { hostname: 'DESKTOP-DEV', version: 'v0.13.2' },
      windowBucketId: 'aw-watcher-window_win',
    });

    expect(report.totalSeconds).toBe(4203);
    expect(report.codingSeconds).toBe(3600);
    expect(report.notAfkSeconds).toBe(3000);
    expect(report.afkSeconds).toBe(900);
    expect(report.pomodoroSessions).toBe(2);
    expect(report.pomodoroSeconds).toBe(2700);
    expect(report.peakHour).toBe(11);
    expect(report.topApps[0]).toMatchObject({ app: 'Code', seconds: 3600, category: 'coding' });
    expect(report.topTitles[0]).toMatchObject({ app: 'Code', title: 'App.tsx - DevSpace', seconds: 3600 });
    expect(report.topDomains).toEqual([{ domain: 'github.com', seconds: 400, pct: 100 }]);
    expect(report.dailyStats).toHaveLength(2);
    expect(report.dailyStats[0].codingSeconds).toBe(1200);
    expect(report.dailyStats[1].seconds).toBe(3003);
    // Timeline omits events shorter than 5 seconds and sorts newest first
    expect(report.timeline).toHaveLength(3);
    expect(report.timeline[0].app).toBe('Chrome');
    expect(report.buckets).toHaveLength(2);
    expect(report.serverInfo?.version).toBe('v0.13.2');
  });

  it('builds easy Windows PowerShell and TOML CORS setup including main production site', () => {
    const origins = getAwAllowedOrigins();
    expect(origins).toContain(DEVSPACE_PRODUCTION_URL);
    expect(origins).toContain('http://localhost:3000');

    const snippet = buildAwCorsSnippet();
    expect(snippet).toContain('[server]');
    expect(snippet).toContain(DEVSPACE_PRODUCTION_URL);

    const ps = buildAwWindowsPowerShellCommand();
    expect(ps).toContain('aw-server.toml');
    expect(ps).toContain(DEVSPACE_PRODUCTION_URL);
    expect(ps).toContain('UTF8Encoding');
  });
});

describe('startup sound local cache helpers', () => {
  it('prefixes startup audio cache IDs cleanly and reads from IndexedDB without throwing', async () => {
    expect(getStartupAudioCacheId('1:1')).toBe(`${STARTUP_AUDIO_PREFIX}1:1`);
    const cached = await getCachedStartupAyah('1:1');
    expect(cached).toBeUndefined();
  });
});
