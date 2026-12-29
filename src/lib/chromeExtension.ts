export const DEVSPACE_PUBLIC_URL = 'https://dev-space-hazel.vercel.app/';

export function buildChromeExtensionManifest() {
  return {
    manifest_version: 3,
    name: 'DevSpace — Developer Start Page',
    version: '1.0.0',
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
    version: '1.0.0',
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
