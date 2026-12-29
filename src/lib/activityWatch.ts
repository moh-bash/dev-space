export const DEFAULT_AW_URL = 'http://localhost:5600';
export const DEVSPACE_PRODUCTION_URL = 'https://dev-space-hazel.vercel.app';
export const AW_DOWNLOAD_URL = 'https://activitywatch.net/';
export const AW_GITHUB_URL = 'https://github.com/ActivityWatch/activitywatch';
export const AW_POMODORO_BUCKET = 'aw-watcher-devspace-pomodoro';
export const AW_WINDOWS_CONFIG_DIR = '%LOCALAPPDATA%\\activitywatch\\activitywatch\\aw-server';
export const AW_WINDOWS_CONFIG_PATH = `${AW_WINDOWS_CONFIG_DIR}\\aw-server.toml`;

export function getAwAllowedOrigins(): string[] {
  const origins = new Set<string>([
    DEVSPACE_PRODUCTION_URL,
    'http://localhost:3000',
  ]);
  if (typeof window !== 'undefined' && window.location?.origin && window.location.origin !== 'null') {
    origins.add(window.location.origin);
  }
  return Array.from(origins);
}

export function buildAwCorsSnippet(): string {
  return `[server]
cors_origins = "${getAwAllowedOrigins().join(',')}"`;
}

/**
 * Generates a single paste-ready Windows PowerShell command that locates or creates
 * aw-server.toml, safely updates cors_origins (including the main production site),
 * and writes UTF-8 without BOM so ActivityWatch parses it cleanly.
 */
export function buildAwWindowsPowerShellCommand(): string {
  const origins = getAwAllowedOrigins().join(',');
  return `$d="$env:LOCALAPPDATA\\activitywatch\\activitywatch\\aw-server"; $p="$d\\aw-server.toml"; New-Item -ItemType Directory -Force -Path $d | Out-Null; $line='cors_origins = "${origins}"'; if(Test-Path $p){$c=Get-Content $p -Raw; if($c -match '(?m)^#?\\s*cors_origins\\s*=.*$'){$c=$c -replace '(?m)^#?\\s*cors_origins\\s*=.*$',$line}elseif($c -match '(?m)^\\[server\\]\\s*$'){$c=$c -replace '(?m)^\\[server\\]\\s*$',"[server]\`r\`n$line"}else{$c=$c.TrimEnd()+"\`r\`n\`r\`n[server]\`r\`n$line\`r\`n"}}else{$c="[server]\`r\`n$line\`r\`n"}; [IO.File]::WriteAllText($p,$c,[Text.UTF8Encoding]::new($false)); Write-Host "Done! Restart ActivityWatch." -ForegroundColor Green`;
}

/**
 * Generates a single paste-ready macOS/Linux command to open the aw-server config folder.
 */
export function buildAwOpenFolderHint(): string {
  return AW_WINDOWS_CONFIG_DIR;
}

export const AW_CORS_SNIPPET = `[server]
cors_origins = "${DEVSPACE_PRODUCTION_URL},http://localhost:3000"`;

export type AwCategoryId = 'coding' | 'browsing' | 'communication' | 'media' | 'other';
export type AwDateRange = 'today' | 'yesterday' | '7d' | '30d';

export interface AwBucketMeta {
  id: string;
  type?: string;
  client?: string;
  hostname?: string;
  created?: string;
}

export interface AwServerInfo {
  hostname?: string;
  version?: string;
  device_id?: string;
}

export interface AwEvent {
  timestamp: string;
  duration: number;
  data?: {
    app?: string;
    title?: string;
    url?: string;
    label?: string;
    status?: string;
  };
}

export interface AwAppStat {
  app: string;
  seconds: number;
  pct?: number;
  category?: AwCategoryId;
  sampleTitle: string;
}

export interface AwTitleStat {
  app: string;
  title: string;
  seconds: number;
  category: AwCategoryId;
}

export interface AwDomainStat {
  domain: string;
  seconds: number;
  pct?: number;
}

export interface AwCategoryStat {
  id: AwCategoryId;
  seconds: number;
  pct: number;
}

export interface AwDailyStat {
  dateKey: string;
  label: string;
  seconds: number;
  codingSeconds: number;
}

export interface AwTimelineSegment {
  timestamp: string;
  startMs: number;
  duration: number;
  app: string;
  title: string;
  category: AwCategoryId;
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

export interface AwFullReport extends AwTodaySummary {
  range: AwDateRange;
  rangeStartIso: string;
  rangeEndIso: string;
  notAfkSeconds: number;
  afkSeconds: number;
  pomodoroSessions: number;
  pomodoroSeconds: number;
  peakHour: number | null;
  topTitles: AwTitleStat[];
  dailyStats: AwDailyStat[];
  timeline: AwTimelineSegment[];
  buckets: AwBucketMeta[];
  serverInfo: AwServerInfo | null;
}

export type AwFetchResult =
  | { ok: true; data: AwTodaySummary }
  | { ok: false; reason: 'invalid-url' | 'offline' | 'cors' | 'error'; message: string };

export type AwReportResult =
  | { ok: true; data: AwFullReport }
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

export function classifyApp(app: string, title: string): AwCategoryId {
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

function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getAwDateRangeBounds(range: AwDateRange, now = new Date()): { start: Date; end: Date } {
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  if (range === 'yesterday') {
    const start = new Date(startOfToday);
    start.setDate(start.getDate() - 1);
    const end = new Date(startOfToday.getTime() - 1);
    return { start, end };
  }
  if (range === '7d') {
    const start = new Date(startOfToday);
    start.setDate(start.getDate() - 6);
    return { start, end: now };
  }
  if (range === '30d') {
    const start = new Date(startOfToday);
    start.setDate(start.getDate() - 29);
    return { start, end: now };
  }
  return { start: startOfToday, end: now };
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

export function buildFullActivityWatchReport(params: {
  range: AwDateRange;
  start: Date;
  end: Date;
  windowEvents: AwEvent[];
  webEvents: AwEvent[];
  afkEvents: AwEvent[];
  pomodoroEvents: AwEvent[];
  buckets: AwBucketMeta[];
  serverInfo: AwServerInfo | null;
  windowBucketId?: string;
  webBucketId?: string;
}): AwFullReport {
  const {
    range,
    start,
    end,
    windowEvents,
    webEvents,
    afkEvents,
    pomodoroEvents,
    buckets,
    serverInfo,
    windowBucketId,
    webBucketId,
  } = params;

  const appMap = new Map<string, { seconds: number; sampleTitle: string; category: AwCategoryId }>();
  const titleMap = new Map<string, { app: string; title: string; seconds: number; category: AwCategoryId }>();
  const domainMap = new Map<string, number>();
  const hourlySeconds = new Array<number>(24).fill(0);
  const dailyMap = new Map<string, { seconds: number; codingSeconds: number }>();
  const catMap: Record<AwCategoryId, number> = {
    coding: 0,
    browsing: 0,
    communication: 0,
    media: 0,
    other: 0,
  };
  const timeline: AwTimelineSegment[] = [];

  // Pre-seed daily buckets so charts show empty days cleanly
  const cursor = new Date(start.getFullYear(), start.getMonth(), start.getDate());
  const endDay = new Date(end.getFullYear(), end.getMonth(), end.getDate());
  while (cursor <= endDay) {
    dailyMap.set(toDateKey(cursor), { seconds: 0, codingSeconds: 0 });
    cursor.setDate(cursor.getDate() + 1);
  }

  let totalSeconds = 0;

  for (const ev of windowEvents) {
    const dur = Number(ev.duration);
    if (!Number.isFinite(dur) || dur <= 0) continue;
    const app = (ev.data?.app ?? '').trim() || 'Unknown';
    const title = (ev.data?.title ?? '').trim();
    const category = classifyApp(app, title);

    totalSeconds += dur;
    catMap[category] += dur;

    const existingApp = appMap.get(app);
    if (existingApp) {
      existingApp.seconds += dur;
      if (!existingApp.sampleTitle && title) existingApp.sampleTitle = title;
    } else {
      appMap.set(app, { seconds: dur, sampleTitle: title, category });
    }

    if (title) {
      const titleKey = `${app}::${title}`;
      const existingTitle = titleMap.get(titleKey);
      if (existingTitle) {
        existingTitle.seconds += dur;
      } else {
        titleMap.set(titleKey, { app, title, seconds: dur, category });
      }
    }

    const ts = new Date(ev.timestamp);
    if (!Number.isNaN(ts.getTime())) {
      hourlySeconds[ts.getHours()] += dur;
      const dKey = toDateKey(ts);
      const dayEntry = dailyMap.get(dKey) ?? { seconds: 0, codingSeconds: 0 };
      dayEntry.seconds += dur;
      if (category === 'coding') dayEntry.codingSeconds += dur;
      dailyMap.set(dKey, dayEntry);

      if (dur >= 5) {
        timeline.push({
          timestamp: ev.timestamp,
          startMs: ts.getTime(),
          duration: Math.round(dur),
          app,
          title,
          category,
        });
      }
    }
  }

  let totalWebSeconds = 0;
  for (const ev of webEvents) {
    const dur = Number(ev.duration);
    if (!Number.isFinite(dur) || dur <= 0) continue;
    const domain = extractDomain(ev.data?.url);
    if (!domain) continue;
    totalWebSeconds += dur;
    domainMap.set(domain, (domainMap.get(domain) ?? 0) + dur);
  }

  let notAfkSeconds = 0;
  let afkSeconds = 0;
  for (const ev of afkEvents) {
    const dur = Number(ev.duration);
    if (!Number.isFinite(dur) || dur <= 0) continue;
    if (ev.data?.status === 'afk') afkSeconds += dur;
    else if (ev.data?.status === 'not-afk') notAfkSeconds += dur;
  }

  let pomodoroSessions = 0;
  let pomodoroSeconds = 0;
  for (const ev of pomodoroEvents) {
    const dur = Number(ev.duration);
    if (!Number.isFinite(dur) || dur <= 0) continue;
    pomodoroSessions += 1;
    pomodoroSeconds += dur;
  }

  const topApps: AwAppStat[] = Array.from(appMap.entries())
    .map(([app, info]) => ({
      app,
      seconds: Math.round(info.seconds),
      pct: totalSeconds > 0 ? Math.round((info.seconds / totalSeconds) * 100) : 0,
      category: info.category,
      sampleTitle: info.sampleTitle,
    }))
    .sort((a, b) => b.seconds - a.seconds)
    .slice(0, 25);

  const topTitles: AwTitleStat[] = Array.from(titleMap.values())
    .map((item) => ({ ...item, seconds: Math.round(item.seconds) }))
    .sort((a, b) => b.seconds - a.seconds)
    .slice(0, 20);

  const topDomains: AwDomainStat[] = Array.from(domainMap.entries())
    .map(([domain, seconds]) => ({
      domain,
      seconds: Math.round(seconds),
      pct: totalWebSeconds > 0 ? Math.round((seconds / totalWebSeconds) * 100) : 0,
    }))
    .sort((a, b) => b.seconds - a.seconds)
    .slice(0, 25);

  const categories: AwCategoryStat[] = (Object.entries(catMap) as Array<[AwCategoryId, number]>)
    .filter(([, secs]) => secs > 0)
    .map(([id, secs]) => ({
      id,
      seconds: Math.round(secs),
      pct: totalSeconds > 0 ? Math.round((secs / totalSeconds) * 100) : 0,
    }))
    .sort((a, b) => b.seconds - a.seconds);

  const dailyStats: AwDailyStat[] = Array.from(dailyMap.entries()).map(([dateKey, vals]) => ({
    dateKey,
    label: dateKey.slice(5),
    seconds: Math.round(vals.seconds),
    codingSeconds: Math.round(vals.codingSeconds),
  }));

  let peakHour: number | null = null;
  let peakVal = 0;
  hourlySeconds.forEach((v, idx) => {
    if (v > peakVal) {
      peakVal = v;
      peakHour = idx;
    }
  });

  timeline.sort((a, b) => b.startMs - a.startMs);

  return {
    range,
    rangeStartIso: start.toISOString(),
    rangeEndIso: end.toISOString(),
    totalSeconds: Math.round(totalSeconds),
    codingSeconds: Math.round(catMap.coding),
    notAfkSeconds: Math.round(notAfkSeconds),
    afkSeconds: Math.round(afkSeconds),
    pomodoroSessions,
    pomodoroSeconds: Math.round(pomodoroSeconds),
    peakHour,
    topApps,
    topTitles,
    topDomains,
    hourlySeconds: hourlySeconds.map((v) => Math.round(v)),
    dailyStats,
    timeline: timeline.slice(0, 120),
    categories,
    buckets,
    serverInfo,
    windowBucketId,
    webBucketId,
    updatedAt: Date.now(),
  };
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

    const { start, end } = getAwDateRangeBounds('today');
    const qs = `start=${encodeURIComponent(start.toISOString())}&end=${encodeURIComponent(end.toISOString())}&limit=1000`;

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

export async function fetchActivityWatchReport(
  rawBaseUrl: string | undefined,
  range: AwDateRange = 'today',
): Promise<AwReportResult> {
  const baseUrl = normalizeAwUrl(rawBaseUrl);
  if (!isSafeActivityWatchUrl(baseUrl)) {
    return {
      ok: false,
      reason: 'invalid-url',
      message: 'Only http://localhost, http://127.0.0.1, or https:// URLs are allowed.',
    };
  }

  try {
    const [bucketsRaw, serverInfoRaw] = await Promise.all([
      fetchJsonWithTimeout(`${baseUrl}/api/0/buckets/`, 6000) as Promise<Record<string, AwBucketMeta>>,
      fetchJsonWithTimeout(`${baseUrl}/api/0/info`, 3500).catch(() => null),
    ]);
    const buckets = Object.values(bucketsRaw ?? {});
    const windowBucket =
      buckets.find((b) => b.id.startsWith('aw-watcher-window_')) ??
      buckets.find((b) => b.type === 'currentwindow');
    const webBucket =
      buckets.find((b) => b.id.startsWith('aw-watcher-web-')) ??
      buckets.find((b) => b.type === 'web.tab.current');
    const afkBucket =
      buckets.find((b) => b.id.startsWith('aw-watcher-afk_')) ??
      buckets.find((b) => b.type === 'afkstatus');
    const pomodoroBucket = buckets.find((b) => b.id === AW_POMODORO_BUCKET);

    const { start, end } = getAwDateRangeBounds(range);
    const limit = range === '30d' ? 5000 : range === '7d' ? 3000 : 1500;
    const qs = `start=${encodeURIComponent(start.toISOString())}&end=${encodeURIComponent(end.toISOString())}&limit=${limit}`;

    const safeEvents = (bucket: AwBucketMeta | undefined) =>
      bucket
        ? fetchJsonWithTimeout(`${baseUrl}/api/0/buckets/${encodeURIComponent(bucket.id)}/events?${qs}`, 8000)
            .then((r) => (Array.isArray(r) ? (r as AwEvent[]) : []))
            .catch(() => [])
        : Promise.resolve([]);

    const [windowEvents, webEvents, afkEvents, pomodoroEvents] = await Promise.all([
      safeEvents(windowBucket),
      safeEvents(webBucket),
      safeEvents(afkBucket),
      safeEvents(pomodoroBucket),
    ]);

    return {
      ok: true,
      data: buildFullActivityWatchReport({
        range,
        start,
        end,
        windowEvents,
        webEvents,
        afkEvents,
        pomodoroEvents,
        buckets,
        serverInfo: serverInfoRaw && typeof serverInfoRaw === 'object' ? (serverInfoRaw as AwServerInfo) : null,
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
