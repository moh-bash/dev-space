import { describe, expect, it } from 'vitest';
import { AMBIENT_OPTIONS } from '@/src/lib/ambientAudio';
import {
  APP_VERSION,
  buildChromeExtensionManifest,
  buildChromeRedirectManifest,
  compareVersions,
} from '@/src/lib/chromeExtension';

describe('Ambient Soundscapes & Extension Updates', () => {
  it('defines off, rain, night, and white ambient sound modes', () => {
    const ids = AMBIENT_OPTIONS.map((o) => o.id);
    expect(ids).toEqual(['off', 'rain', 'night', 'white']);
  });

  it('uses consistent APP_VERSION 1.1.0 across extension manifests', () => {
    expect(APP_VERSION).toBe('1.1.0');
    expect(buildChromeExtensionManifest().version).toBe(APP_VERSION);
    expect(buildChromeRedirectManifest().version).toBe(APP_VERSION);
  });

  it('compares semantic versions accurately', () => {
    expect(compareVersions('1.1.0', '1.0.9')).toBe(1);
    expect(compareVersions('1.1.0', '1.1.0')).toBe(0);
    expect(compareVersions('1.0.0', '2.0.0')).toBe(-1);
    expect(compareVersions('v1.2.1', '1.2.0')).toBe(1);
  });
});
