import { describe, expect, it } from 'vitest';
import { parseRssXml } from '@/src/lib/rssReader';
import {
  aggregateActivityWatchEvents,
  formatDurationShort,
  isSafeActivityWatchUrl,
} from '@/src/lib/activityWatch';

describe('RSS / Atom XML Parser', () => {
  const source = {
    id: 'rss_test',
    name: 'Test Feed',
    url: 'https://example.com/feed.xml',
    category: 'Tech',
    enabled: true,
    createdAt: Date.now(),
  };

  it('parses RSS 2.0 items safely and drops unsafe links', () => {
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
      <rss version="2.0"><channel><title>Tech</title>
        <item>
          <title>Vite 6 Released</title>
          <link>https://vite.dev/blog/vite6</link>
          <description><![CDATA[<p>Faster <b>builds</b> for everyone.</p>]]></description>
          <pubDate>Mon, 01 Jan 2025 10:00:00 GMT</pubDate>
        </item>
        <item>
          <title>XSS Attempt</title>
          <link>javascript:alert(1)</link>
          <description>Bad</description>
        </item>
      </channel></rss>`;
    const articles = parseRssXml(xml, source);
    expect(articles).toHaveLength(1);
    expect(articles[0].title).toBe('Vite 6 Released');
    expect(articles[0].summary).toBe('Faster builds for everyone.');
  });

  it('parses Atom entries when RSS items are absent', () => {
    const atom = `<?xml version="1.0" encoding="UTF-8"?>
      <feed xmlns="http://www.w3.org/2005/Atom">
        <entry>
          <title>TypeScript Tips</title>
          <link rel="alternate" href="https://example.com/ts-tips" />
          <summary>Strict mode guide</summary>
          <updated>2025-02-01T12:00:00Z</updated>
        </entry>
      </feed>`;
    const articles = parseRssXml(atom, source);
    expect(articles).toHaveLength(1);
    expect(articles[0].link).toBe('https://example.com/ts-tips');
    expect(articles[0].summary).toBe('Strict mode guide');
  });
});

describe('ActivityWatch Helpers', () => {
  it('validates allowed ActivityWatch server URLs strictly', () => {
    expect(isSafeActivityWatchUrl('http://localhost:5600')).toBe(true);
    expect(isSafeActivityWatchUrl('http://127.0.0.1:5600')).toBe(true);
    expect(isSafeActivityWatchUrl('https://aw.example.com')).toBe(true);
    expect(isSafeActivityWatchUrl('http://evil.example.com:5600')).toBe(false);
    expect(isSafeActivityWatchUrl('javascript:alert(1)')).toBe(false);
  });

  it('aggregates window and web events into KPIs, apps, domains, hours, and categories', () => {
    const summary = aggregateActivityWatchEvents(
      [
        {
          timestamp: '2025-05-01T09:15:00.000Z',
          duration: 3600,
          data: { app: 'Code.exe', title: 'App.tsx - Visual Studio Code' },
        },
        {
          timestamp: '2025-05-01T10:30:00.000Z',
          duration: 1800,
          data: { app: 'chrome.exe', title: 'GitHub' },
        },
        {
          timestamp: '2025-05-01T11:00:00.000Z',
          duration: 0,
          data: { app: 'Ignored' },
        },
      ],
      [
        {
          timestamp: '2025-05-01T10:35:00.000Z',
          duration: 1200,
          data: { url: 'https://www.github.com/moh-bash/dev-space' },
        },
        {
          timestamp: '2025-05-01T10:55:00.000Z',
          duration: 300,
          data: { url: 'javascript:alert(1)' },
        },
      ],
    );

    expect(summary.totalSeconds).toBe(5400);
    expect(summary.codingSeconds).toBe(3600);
    expect(summary.topApps[0].app).toBe('Code.exe');
    expect(summary.topDomains).toEqual([{ domain: 'github.com', seconds: 1200 }]);
    expect(summary.categories.find((c) => c.id === 'coding')?.pct).toBe(67);
  });

  it('formats durations cleanly in English and Arabic', () => {
    expect(formatDurationShort(5400, false)).toBe('1h 30m');
    expect(formatDurationShort(5400, true)).toBe('1س 30د');
    expect(formatDurationShort(120, false)).toBe('2m');
    expect(formatDurationShort(0, true)).toBe('0د');
  });
});
