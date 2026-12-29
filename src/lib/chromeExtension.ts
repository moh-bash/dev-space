export const DEVSPACE_PUBLIC_URL = 'https://dev-space-hazel.vercel.app/';
export const APP_VERSION = '1.1.0';

export interface ExtensionVersionInfo {
  version: string;
  releasedAt: string;
  schemaVersion: number;
  updateUrl: string;
  notesAr: string[];
  notesEn: string[];
}

export interface UpdateCheckResult {
  status: 'up-to-date' | 'update-available' | 'error';
  currentVersion: string;
  latestVersion?: string;
  info?: ExtensionVersionInfo;
  error?: string;
}

export function compareVersions(a: string, b: string): number {
  const parse = (v: string) =>
    v
      .replace(/^v/i, '')
      .split('.')
      .map((part) => {
        const num = Number.parseInt(part, 10);
        return Number.isFinite(num) ? num : 0;
      });
  const pa = parse(a);
  const pb = parse(b);
  const len = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < len; i += 1) {
    const da = pa[i] ?? 0;
    const db = pb[i] ?? 0;
    if (da > db) return 1;
    if (da < db) return -1;
  }
  return 0;
}

export async function checkForExtensionUpdate(): Promise<UpdateCheckResult> {
  try {
    const response = await fetch(`/version.json?t=${Date.now()}`, {
      cache: 'no-store',
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const data = (await response.json()) as Partial<ExtensionVersionInfo>;
    if (typeof data.version !== 'string' || !data.version.trim()) {
      throw new Error('Invalid version manifest');
    }
    const info: ExtensionVersionInfo = {
      version: data.version.trim(),
      releasedAt: typeof data.releasedAt === 'string' ? data.releasedAt : '',
      schemaVersion: typeof data.schemaVersion === 'number' ? data.schemaVersion : 7,
      updateUrl:
        typeof data.updateUrl === 'string' && data.updateUrl.startsWith('https://')
          ? data.updateUrl
          : DEVSPACE_PUBLIC_URL,
      notesAr: Array.isArray(data.notesAr) ? data.notesAr.map(String) : [],
      notesEn: Array.isArray(data.notesEn) ? data.notesEn.map(String) : [],
    };
    const isNewer = compareVersions(info.version, APP_VERSION) > 0;
    return {
      status: isNewer ? 'update-available' : 'up-to-date',
      currentVersion: APP_VERSION,
      latestVersion: info.version,
      info,
    };
  } catch (err) {
    return {
      status: 'error',
      currentVersion: APP_VERSION,
      error: err instanceof Error ? err.message : 'Unable to check for updates.',
    };
  }
}

export function buildChromeExtensionManifest() {
  return {
    manifest_version: 3,
    name: 'DevSpace — Developer Start Page',
    version: APP_VERSION,
    description:
      'Your Workspace. Your Workflow. Your DevSpace. A local-first, customizable developer New Tab start page with Arabic & English support.',
    chrome_url_overrides: {
      newtab: 'index.html',
    },
    offline_enabled: true,
    icons: {
      '192': 'pwa-192x192.png',
      '512': 'pwa-512x512.png',
    },
  };
}

/**
 * Lightweight Manifest V3 config that turns any browser New Tab directly into
 * the hosted DevSpace start page without publishing to the Chrome Web Store.
 */
export function buildChromeRedirectManifest() {
  return {
    manifest_version: 3,
    name: 'DevSpace New Tab',
    version: APP_VERSION,
    description: 'Opens DevSpace (https://dev-space-hazel.vercel.app/) on every new browser tab.',
    chrome_url_overrides: {
      newtab: 'newtab.html',
    },
  };
}

/**
 * MV3-CSP-safe HTML redirect (meta refresh only — no inline scripts).
 */
export function buildChromeRedirectHtml(targetUrl: string = DEVSPACE_PUBLIC_URL): string {
  const safeUrl = targetUrl.startsWith('https://') ? targetUrl : DEVSPACE_PUBLIC_URL;
  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>DevSpace — New Tab</title>
    <meta http-equiv="refresh" content="0; url=${safeUrl}" />
    <style>
      body {
        margin: 0;
        min-height: 100vh;
        display: flex;
        align-items: center;
        justify-content: center;
        background: #080b12;
        color: #f8fafc;
        font-family: system-ui, -apple-system, sans-serif;
      }
      a { color: #60a5fa; text-decoration: none; font-weight: 500; }
      a:hover { text-decoration: underline; }
    </style>
  </head>
  <body>
    <p>Opening <a href="${safeUrl}">DevSpace</a>…</p>
  </body>
</html>
`;
}

function triggerDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function downloadChromeManifestJson(): void {
  triggerDownload(
    'manifest.json',
    JSON.stringify(buildChromeExtensionManifest(), null, 2),
    'application/json',
  );
}

export function downloadChromeRedirectManifestJson(): void {
  triggerDownload(
    'manifest.json',
    JSON.stringify(buildChromeRedirectManifest(), null, 2),
    'application/json',
  );
}

export function downloadChromeRedirectHtml(targetUrl: string = DEVSPACE_PUBLIC_URL): void {
  triggerDownload('newtab.html', buildChromeRedirectHtml(targetUrl), 'text/html');
}
