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

export function downloadChromeManifestJson(): void {
  const manifest = buildChromeExtensionManifest();
  const blob = new Blob([JSON.stringify(manifest, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'manifest.json';
  a.click();
  URL.revokeObjectURL(url);
}
