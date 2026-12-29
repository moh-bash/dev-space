import { describe, expect, it } from 'vitest';
import {
  buildSearchUrl,
  BUILT_IN_SEARCH_ENGINES,
  getAllSearchEngines,
  resolveSearchEngine,
  validateSearchUrlTemplate,
} from '@/src/lib/searchEngines';

describe('Search Engines & Safe URL Building', () => {
  it('provides all 6 required built-in search engines with Google as default', () => {
    const ids = BUILT_IN_SEARCH_ENGINES.map((e) => e.id);
    expect(ids).toEqual(['google', 'duckduckgo', 'bing', 'brave', 'ecosia', 'startpage']);
    expect(resolveSearchEngine(undefined, []).id).toBe('google');
    expect(resolveSearchEngine('unknown-id', []).id).toBe('google');
  });

  it('safely URL-encodes queries including spaces, symbols, and unicode', () => {
    const url = buildSearchUrl(
      'https://www.google.com/search?q={query}',
      'react hooks & state=1 café',
    );
    expect(url).toBe(
      'https://www.google.com/search?q=react%20hooks%20%26%20state%3D1%20caf%C3%A9',
    );
    expect(buildSearchUrl('https://www.google.com/search?q={query}', '   ')).toBeNull();
    expect(buildSearchUrl('https://www.google.com/search?q=missing', 'hello')).toBeNull();
    expect(buildSearchUrl('javascript:alert({query})', '1')).toBeNull();
  });

  it('validates custom HTTPS {query} templates and rejects unsafe or local URLs', () => {
    expect(validateSearchUrlTemplate('https://github.com/search?q={query}').valid).toBe(true);
    expect(validateSearchUrlTemplate('http://example.com/search?q={query}').valid).toBe(false);
    expect(validateSearchUrlTemplate('https://example.com/search').valid).toBe(false);
    expect(validateSearchUrlTemplate('https://user:pass@example.com/?q={query}').valid).toBe(false);
    expect(validateSearchUrlTemplate('https://localhost/search?q={query}').valid).toBe(false);
    expect(validateSearchUrlTemplate('https://127.0.0.1/search?q={query}').valid).toBe(false);
    expect(validateSearchUrlTemplate('https://192.168.1.5/search?q={query}').valid).toBe(false);
    expect(validateSearchUrlTemplate('https://10.0.0.2/search?q={query}').valid).toBe(false);
  });

  it('merges custom engines in order and resolves custom engine IDs', () => {
    const custom = [
      {
        id: 'eng_mdn',
        name: 'MDN Search',
        shortLabel: 'MDN',
        urlTemplate: 'https://developer.mozilla.org/en-US/search?q={query}',
        order: 1,
        createdAt: 1,
        isCustom: true as const,
      },
      {
        id: 'eng_gh',
        name: 'GitHub',
        shortLabel: 'GH',
        urlTemplate: 'https://github.com/search?q={query}',
        order: 0,
        createdAt: 2,
        isCustom: true as const,
      },
    ];
    const all = getAllSearchEngines(custom);
    expect(all.length).toBe(BUILT_IN_SEARCH_ENGINES.length + 2);
    expect(all[BUILT_IN_SEARCH_ENGINES.length].id).toBe('eng_gh');
    expect(resolveSearchEngine('eng_mdn', custom).name).toBe('MDN Search');
  });
});
