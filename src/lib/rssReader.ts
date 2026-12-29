import { cacheRepo } from '@/src/database/repositories';
import { isSafeHttpUrl } from '@/src/lib/security';
import type { RssFeedSource } from '@/src/types';

export interface RssArticle {
  id: string;
  feedId: string;
  feedName: string;
  title: string;
  link: string;
  summary: string;
  publishedAt: number;
  category: string;
}

export function createDefaultRssFeeds(now = Date.now()): RssFeedSource[] {
  return [
    {
      id: 'rss_hn',
      name: 'Hacker News',
      url: 'https://hnrss.org/frontpage',
      category: 'Tech',
      enabled: true,
      createdAt: now,
    },
    {
      id: 'rss_devto',
      name: 'DEV Community',
      url: 'https://dev.to/feed',
      category: 'Dev',
      enabled: true,
      createdAt: now + 1,
    },
    {
      id: 'rss_react',
      name: 'React Blog',
      url: 'https://react.dev/rss.xml',
      category: 'Frontend',
      enabled: true,
      createdAt: now + 2,
    },
    {
      id: 'rss_css',
      name: 'CSS-Tricks',
      url: 'https://css-tricks.com/feed/',
      category: 'Frontend',
      enabled: true,
      createdAt: now + 3,
    },
    {
      id: 'rss_hsoub',
      name: 'أكاديمية حسوب',
      url: 'https://academy.hsoub.com/rss/1-academy.xml/',
      category: 'عربي',
      enabled: true,
      createdAt: now + 4,
    },
  ];
}

function stripTagsToPlainText(raw: string): string {
  if (!raw) return '';
  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(raw, 'text/html');
    return (doc.body.textContent ?? '').replace(/\s+/g, ' ').trim().slice(0, 180);
  }
  return raw.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 180);
}

/**
 * Safely parses RSS 2.0 or Atom XML using DOMParser.
 * Validates all article links via isSafeHttpUrl and returns plain-text summaries only.
 */
export function parseRssXml(xml: string, source: RssFeedSource): RssArticle[] {
  if (typeof DOMParser === 'undefined' || !xml.trim()) return [];
  const doc = new DOMParser().parseFromString(xml, 'text/xml');
  if (doc.querySelector('parsererror')) return [];

  const articles: RssArticle[] = [];

  // RSS 2.0 <item>
  const rssItems = Array.from(doc.querySelectorAll('item'));
  for (const item of rssItems.slice(0, 12)) {
    const title = item.querySelector('title')?.textContent?.trim() ?? '';
    const link = item.querySelector('link')?.textContent?.trim() ?? '';
    const desc =
      item.querySelector('description')?.textContent ??
      item.querySelector('content\\:encoded')?.textContent ??
      '';
    const pubDateStr = item.querySelector('pubDate')?.textContent?.trim() ?? '';
    const parsedTime = pubDateStr ? Date.parse(pubDateStr) : Date.now();
    if (!title || !isSafeHttpUrl(link)) continue;
    articles.push({
      id: `${source.id}:${link}`,
      feedId: source.id,
      feedName: source.name,
      title,
      link,
      summary: stripTagsToPlainText(desc),
      publishedAt: Number.isFinite(parsedTime) ? parsedTime : Date.now(),
      category: source.category,
    });
  }

  // Atom <entry> fallback
  if (articles.length === 0) {
    const entries = Array.from(doc.querySelectorAll('entry'));
    for (const entry of entries.slice(0, 12)) {
      const title = entry.querySelector('title')?.textContent?.trim() ?? '';
      const linkEl =
        entry.querySelector('link[rel="alternate"]') ?? entry.querySelector('link[href]');
      const link = linkEl?.getAttribute('href')?.trim() ?? linkEl?.textContent?.trim() ?? '';
      const summaryRaw =
        entry.querySelector('summary')?.textContent ??
        entry.querySelector('content')?.textContent ??
        '';
      const updatedStr =
        entry.querySelector('published')?.textContent?.trim() ??
        entry.querySelector('updated')?.textContent?.trim() ??
        '';
      const parsedTime = updatedStr ? Date.parse(updatedStr) : Date.now();
      if (!title || !isSafeHttpUrl(link)) continue;
      articles.push({
        id: `${source.id}:${link}`,
        feedId: source.id,
        feedName: source.name,
        title,
        link,
        summary: stripTagsToPlainText(summaryRaw),
        publishedAt: Number.isFinite(parsedTime) ? parsedTime : Date.now(),
        category: source.category,
      });
    }
  }

  return articles;
}

const RSS_CACHE_TTL_MS = 15 * 60 * 1000; // 15 min

export async function fetchRssFeed(source: RssFeedSource, forceRefresh = false): Promise<RssArticle[]> {
  if (!isSafeHttpUrl(source.url)) return [];
  const cacheKey = `rss:${source.url}`;

  if (!forceRefresh) {
    const cached = await cacheRepo.get<RssArticle[]>(cacheKey);
    if (cached && !cached.isStale && Array.isArray(cached.data)) {
      return cached.data;
    }
  }

  // 1) Try direct XML fetch first
  try {
    const res = await fetch(source.url, { mode: 'cors' });
    if (res.ok) {
      const xml = await res.text();
      const parsed = parseRssXml(xml, source);
      if (parsed.length > 0) {
        await cacheRepo.set(cacheKey, parsed, RSS_CACHE_TTL_MS);
        return parsed;
      }
    }
  } catch {
    // CORS fallback below
  }

  // 2) CORS-friendly JSON RSS proxy fallback (rss2json public endpoint)
  try {
    const proxyUrl = `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(source.url)}`;
    const res = await fetch(proxyUrl);
    if (res.ok) {
      const json = (await res.json()) as {
        status?: string;
        items?: Array<{
          title?: string;
          link?: string;
          description?: string;
          pubDate?: string;
        }>;
      };
      if (json.status === 'ok' && Array.isArray(json.items)) {
        const articles: RssArticle[] = [];
        for (const item of json.items.slice(0, 12)) {
          const title = typeof item.title === 'string' ? item.title.trim() : '';
          const link = typeof item.link === 'string' ? item.link.trim() : '';
          if (!title || !isSafeHttpUrl(link)) continue;
          const time = item.pubDate ? Date.parse(item.pubDate) : Date.now();
          articles.push({
            id: `${source.id}:${link}`,
            feedId: source.id,
            feedName: source.name,
            title,
            link,
            summary: stripTagsToPlainText(item.description ?? ''),
            publishedAt: Number.isFinite(time) ? time : Date.now(),
            category: source.category,
          });
        }
        if (articles.length > 0) {
          await cacheRepo.set(cacheKey, articles, RSS_CACHE_TTL_MS);
          return articles;
        }
      }
    }
  } catch {
    // Fall back to stale cache if offline
  }

  const stale = await cacheRepo.get<RssArticle[]>(cacheKey);
  return stale?.data ?? [];
}
