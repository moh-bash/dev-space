export const DEFAULT_AW_URL = 'http://localhost:5600';
export const AW_DOWNLOAD_URL = 'https://activitywatch.net/';
export const AW_GITHUB_URL = 'https://github.com/ActivityWatch/activitywatch';
export const AW_POMODORO_BUCKET = 'aw-watcher-devspace-pomodoro';

export const AW_CORS_SNIPPET = `[server]
cors_origins = "http://localhost:3000,https://ais-dev-qw4vjgmsmx3d6n7fqq7l5f-1047434755466.europe-west2.run.app,https://dev-space-hazel.vercel.app"`;

export type AwCategoryId = 'coding' | 'browsing' | 'communication' | 'media' | 'other';

export interface AwBucketMeta {
  id: string;
  type?: string;
  client?: string;
  hostname?: string;
}

export interface AwEvent {
  timestamp: string;
  duration: number;
  data?: {
    app?: string;
    title?: string;
    url?: string;
    label?: string;
  };
}

export interface AwAppStat {
  app: string;
  seconds: number;
  sampleTitle: string;
}

export interface AwDomainStat {
  domain: string;
  seconds: number;
}

export interface AwCategoryStat {
  id: AwCategoryId;
  seconds: number;
  pct: number;
}

export interface AwTodaySummary {
  totalSeconds: number;
  codingSeconds: number;
  topApps: AwAppStat[];
  topDomains: AwDomainStat[];
  hourlySeconds: number[];
  categories: AwCategoryStat[];
  windowBucketId?: string;
  webBucketId?: string;
  updatedAt: number;
}

export type AwFetchResult =
  | { ok: true; data: AwTodaySummary }
  | { ok: false; reason: 'invalid-url' | 'offline' | 'cors' | 'error'; message: string };

/**
 * Allows only localhost/loopback HTTP or HTTPS origins to prevent unsafe schemes
 * and accidental calls to arbitrary plain-HTTP hosts.
 */
export function isSafeActivityWatchUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol === 'https:') return true;
    if (parsed.protocol === 'http:') {
      const host = parsed.hostname.toLowerCase();
      return host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
    }
    return false;
  } catch {
    return false;
  }
}

export function normalizeAwUrl(raw: string | undefined): string {
  const candidate = (raw ?? '').trim() || DEFAULT_AW_URL;
  return candidate.replace(/\/+$/, '');
}

export function formatDurationShort(totalSeconds: number, isAr = false): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  if (isAr) {
    if (hours > 0 && minutes > 0) return `${hours}س ${minutes}د`;
    if (hours > 0) return `${hours}س`;
    if (minutes > 0) return `${minutes}د`;
    return safe > 0 ? `${safe}ث` : '0د';
  }
  if (hours > 0 && minutes > 0) return `${hours}h ${minutes}m`;
  if (hours > 0) return `${hours}h`;
  if (minutes > 0) return `${minutes}m`;
  return safe > 0 ? `${safe}s` : '0m';
}

function classifyApp(app: string, title: string): AwCategoryId {
  const text = `${app} ${title}`.toLowerCase();
  if (
    /\b(code|vscode|cursor|windsurf|webstorm|intellij|pycharm|goland|rider|neovim|nvim|vim|emacs|terminal|powershell|warp|wezterm|alacritty|iterm|git|postman|docker|xcode)\b|cmd\.exe|visual studio/.test(
      text,
    )
  ) {
    return 'coding';
  }
  if (
    /\b(slack|discord|teams|zoom|telegram|whatsapp|signal|outlook|thunderbird|gmail|mail|meet)\b/.test(
      text,
    )
  ) {
    return 'communication';
  }
  if (/\b(spotify|vlc|youtube|netflix|twitch|music|mpv|soundcloud|plex)\b/.test(text)) {
    return 'media';
  }
  if (/\b(chrome|edge|msedge|firefox|brave|safari|arc|opera|vivaldi)\b/.test(text)) {
    return 'browsing';
  }
  return 'other';
}

function extractDomain(rawUrl: string | undefined): string | null {
  if (!rawUrl) return null;
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.hostname.replace(/^www\./i, '').toLowerCase();
  } catch {
    return null;
  }
}

export function aggregateActivityWatchEvents(
  windowEvents: AwEvent[],
  webEvents: AwEvent[] = [],
  meta?: { windowBucketId?: string; webBucketId?: string },
): AwTodaySummary {
  const appMap = new Map<string, { seconds: number; sampleTitle: string }>();
  const domainMap = new Map<string, number>();
  const hourlySeconds = new Array<number>(24).fill(0);
  const catMap: Record<AwCategoryId, number> = {
    coding: 0,
    browsing: 0,
    communication: 0,
    media: 0,
    other: 0,
  };

  let totalSeconds = 0;

  for (const ev of windowEvents) {
    const dur = Number(ev.duration);
    if (!Number.isFinite(dur) || dur <= 0) continue;
    const app = (ev.data?.app ?? '').trim() || 'Unknown';
    const title = (ev.data?.title ?? '').trim();

    totalSeconds += dur;
    const existing = appMap.get(app);
    if (existing) {
      existing.seconds += dur;
      if (!existing.sampleTitle && title) existing.sampleTitle = title;
    } else {
      appMap.set(app, { seconds: dur, sampleTitle: title });
    }

    const category = classifyApp(app, title);
    catMap[category] += dur;

    const ts = new Date(ev.timestamp);
    if (!Number.isNaN(ts.getTime())) {
      hourlySeconds[ts.getHours()] += dur;
    }
  }

  for (const ev of webEvents) {
    const dur = Number(ev.duration);
    if (!Number.isFinite(dur) || dur <= 0) continue;
    const domain = extractDomain(ev.data?.url);
    if (!domain) continue;
    domainMap.set(domain, (domainMap.get(domain) ?? 0) + dur);
  }

  const topApps: AwAppStat[] = Array.from(appMap.entries())
    .map(([app, info]) => ({ app, seconds: Math.round(info.seconds), sampleTitle: info.sampleTitle }))
    .sort((a, b) => b.seconds - a.seconds)
    .slice(0, 8);

  const topDomains: AwDomainStat[] = Array.from(domainMap.entries())
    .map(([domain, seconds]) => ({ domain, seconds: Math.round(seconds) }))
    .sort((a, b) => b.seconds - a.seconds)
    .slice(0, 8);

  const categories: AwCategoryStat[] = (Object.entries(catMap) as Array<[AwCategoryId, number]>)
    .filter(([, secs]) => secs > 0)
    .map(([id, secs]) => ({
      id,
      seconds: Math.round(secs),
      pct: totalSeconds > 0 ? Math.round((secs / totalSeconds) * 100) : 0,
    }))
    .sort((a, b) => b.seconds - a.seconds);

  return {
    totalSeconds: Math.round(totalSeconds),
    codingSeconds: Math.round(catMap.coding),
    topApps,
    topDomains,
    hourlySeconds: hourlySeconds.map((v) => Math.round(v)),
    categories,
    windowBucketId: meta?.windowBucketId,
    webBucketId: meta?.webBucketId,
    updatedAt: Date.now(),
  };
}

function getTodayRangeIso(): { start: string; end: string } {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  return { start: start.toISOString(), end: now.toISOString() };
}

async function fetchJsonWithTimeout(url: string, timeoutMs = 4500): Promise<unknown> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    window.clearTimeout(timer);
  }
}

export async function fetchActivityWatchToday(rawBaseUrl?: string): Promise<AwFetchResult> {
  const baseUrl = normalizeAwUrl(rawBaseUrl);
  if (!isSafeActivityWatchUrl(baseUrl)) {
    return {
      ok: false,
      reason: 'invalid-url',
      message: 'Only http://localhost, http://127.0.0.1, or https:// URLs are allowed.',
    };
  }

  try {
    const bucketsRaw = (await fetchJsonWithTimeout(`${baseUrl}/api/0/buckets/`)) as Record<
      string,
      AwBucketMeta
    >;
    const buckets = Object.values(bucketsRaw ?? {});
    const windowBucket =
      buckets.find((b) => b.id.startsWith('aw-watcher-window_')) ??
      buckets.find((b) => b.type === 'currentwindow');
    const webBucket =
      buckets.find((b) => b.id.startsWith('aw-watcher-web-')) ??
      buckets.find((b) => b.type === 'web.tab.current');

    if (!windowBucket && !webBucket) {
      return {
        ok: true,
        data: aggregateActivityWatchEvents([], []),
      };
    }

    const { start, end } = getTodayRangeIso();
    const qs = `start=${encodeURIComponent(start)}&end=${encodeURIComponent(end)}&limit=1000`;

    const [windowEvents, webEvents] = await Promise.all([
      windowBucket
        ? fetchJsonWithTimeout(`${baseUrl}/api/0/buckets/${encodeURIComponent(windowBucket.id)}/events?${qs}`).then(
            (r) => (Array.isArray(r) ? (r as AwEvent[]) : []),
          )
        : Promise.resolve([]),
      webBucket
        ? fetchJsonWithTimeout(`${baseUrl}/api/0/buckets/${encodeURIComponent(webBucket.id)}/events?${qs}`)
            .then((r) => (Array.isArray(r) ? (r as AwEvent[]) : []))
            .catch(() => [])
        : Promise.resolve([]),
    ]);

    return {
      ok: true,
      data: aggregateActivityWatchEvents(windowEvents, webEvents, {
        windowBucketId: windowBucket?.id,
        webBucketId: webBucket?.id,
      }),
    };
  } catch (err) {
    const isHttpsPage =
      typeof window !== 'undefined' && window.location.protocol === 'https:';
    const isLocalHttpTarget = baseUrl.startsWith('http://');
    const msg = err instanceof Error ? err.message : 'Connection failed';
    if (isHttpsPage && isLocalHttpTarget) {
      return { ok: false, reason: 'cors', message: msg };
    }
    return { ok: false, reason: 'offline', message: msg };
  }
}

export async function pushPomodoroToActivityWatch(
  rawBaseUrl: string | undefined,
  session: { durationSeconds: number; label?: string; startedAtIso?: string },
): Promise<boolean> {
  const baseUrl = normalizeAwUrl(rawBaseUrl);
  if (!isSafeActivityWatchUrl(baseUrl)) return false;

  try {
    const bucketUrl = `${baseUrl}/api/0/buckets/${encodeURIComponent(AW_POMODORO_BUCKET)}`;
    await fetch(bucketUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        client: 'devspace-pomodoro',
        type: 'devspace.pomodoro',
        hostname: 'browser',
      }),
    }).catch(() => undefined);

    const startedAt =
      session.startedAtIso ??
      new Date(Date.now() - Math.max(1, session.durationSeconds) * 1000).toISOString();

    const res = await fetch(`${bucketUrl}/events`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        timestamp: startedAt,
        duration: Math.max(1, Math.round(session.durationSeconds)),
        data: {
          app: 'DevSpace Pomodoro',
          title: (session.label ?? '').trim() || 'Focus session',
        },
      }),
    });
    return res.ok;
  } catch {
    return false;
  }
}
