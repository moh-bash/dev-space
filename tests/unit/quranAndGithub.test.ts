import { describe, expect, it } from 'vitest';
import {
  QURAN_RECITERS,
  buildAyahAudioUrl,
  buildSurahAudioUrl,
  clampQuranNumber,
  formatAudioTime,
} from '@/src/lib/quranAudio';
import {
  computeLanguageBreakdown,
  isValidGitHubUsername,
  sanitizeGitHubUsername,
  type GitHubRepo,
} from '@/src/integrations/github';
import { UI_STYLE_OPTIONS } from '@/src/lib/uiStyles';
import { applyPreferencesToDom } from '@/src/stores/appStore';
import { DEFAULT_PREFERENCES } from '@/src/database/seed';

describe('Quran Audio Helpers', () => {
  it('includes 12 verified reciters and builds padded Surah/Ayah URLs', () => {
    expect(QURAN_RECITERS.length).toBe(12);
    expect(buildSurahAudioUrl('ar.alafasy', 1)).toBe('https://server8.mp3quran.net/afs/001.mp3');
    expect(buildSurahAudioUrl('ar.husary', 114)).toBe('https://server13.mp3quran.net/husr/114.mp3');
    expect(buildAyahAudioUrl('ar.abdulbasitmurattal', 7)).toBe(
      'https://cdn.islamic.network/quran/audio/64/ar.abdulbasitmurattal/7.mp3',
    );
  });

  it('clamps Surah, Page, and Juz indices to valid Quran bounds', () => {
    expect(clampQuranNumber('surah', 0)).toBe(1);
    expect(clampQuranNumber('surah', 999)).toBe(114);
    expect(clampQuranNumber('page', -5)).toBe(1);
    expect(clampQuranNumber('page', 700)).toBe(604);
    expect(clampQuranNumber('juz', 40)).toBe(30);
    expect(formatAudioTime(125)).toBe('2:05');
  });
});

describe('GitHub Profile Helpers', () => {
  it('sanitizes and validates GitHub usernames and URLs', () => {
    expect(sanitizeGitHubUsername('  @torvalds  ')).toBe('torvalds');
    expect(sanitizeGitHubUsername('https://github.com/facebook/react')).toBe('facebook');
    expect(isValidGitHubUsername('octocat')).toBe(true);
    expect(isValidGitHubUsername('-invalid')).toBe(false);
    expect(isValidGitHubUsername('a b')).toBe(false);
  });

  it('computes sorted language breakdown percentages', () => {
    const sampleRepos = [
      { id: 1, language: 'TypeScript' },
      { id: 2, language: 'TypeScript' },
      { id: 3, language: 'Python' },
      { id: 4, language: null },
    ] as GitHubRepo[];
    const stats = computeLanguageBreakdown(sampleRepos);
    expect(stats[0]).toMatchObject({ language: 'TypeScript', count: 2, percent: 67 });
    expect(stats[1]).toMatchObject({ language: 'Python', count: 1, percent: 33 });
  });
});

describe('UI Surface Styles', () => {
  it('exposes 8 surface styles and applies data-ui-style and --ui-blur to DOM', () => {
    expect(UI_STYLE_OPTIONS.map((s) => s.id)).toEqual([
      'glass',
      'blur',
      'paper',
      'neumorphic',
      'candy',
      'flat',
      'brutal',
      'minimal',
    ]);
    applyPreferencesToDom({
      ...DEFAULT_PREFERENCES,
      uiStyle: 'candy',
      uiBlur: 28,
      uiFontScale: 'lg',
    });
    expect(document.documentElement.getAttribute('data-ui-style')).toBe('candy');
    expect(document.documentElement.style.getPropertyValue('--ui-blur')).toBe('28px');
    expect(document.documentElement.style.fontSize).toBe('17px');
  });
});
