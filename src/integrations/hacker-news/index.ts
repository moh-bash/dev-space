import { z } from 'zod';
import { fetchWithCache, type IntegrationResult } from '../client';

const HN_TTL_MS = 5 * 60 * 1000;

export const HackerNewsItemSchema = z.object({
  id: z.number(),
  title: z.string().optional().default('Untitled'),
  url: z.string().optional(),
  by: z.string().optional().default('anonymous'),
  score: z.number().optional().default(0),
  descendants: z.number().optional().default(0),
  time: z.number().optional().default(0),
  type: z.string().optional(),
});

export type HackerNewsItem = z.infer<typeof HackerNewsItemSchema>;

const StoryIdsSchema = z.array(z.number());

export async function fetchHackerNewsStories(
  feed: 'top' | 'new' | 'best' = 'top',
  limit = 10,
  forceRefresh = false,
): Promise<IntegrationResult<HackerNewsItem[]>> {
  const endpointMap = {
    top: 'topstories',
    new: 'newstories',
    best: 'beststories',
  };

  const idsRes = await fetchWithCache({
    key: `hn:ids:${feed}`,
    url: `https://hacker-news.firebaseio.com/v0/${endpointMap[feed]}.json`,
    ttlMs: HN_TTL_MS,
    schema: StoryIdsSchema,
    forceRefresh,
  });

  const sliceIds = idsRes.data.slice(0, Math.min(limit, 25));

  const itemResults = await Promise.allSettled(
    sliceIds.map((id) =>
      fetchWithCache({
        key: `hn:item:${id}`,
        url: `https://hacker-news.firebaseio.com/v0/item/${id}.json`,
        ttlMs: HN_TTL_MS,
        schema: HackerNewsItemSchema,
        forceRefresh,
      }),
    ),
  );

  const stories: HackerNewsItem[] = [];
  for (const res of itemResults) {
    if (res.status === 'fulfilled') {
      stories.push(res.value.data);
    }
  }

  return {
    data: stories,
    fetchedAt: idsRes.fetchedAt,
    fromCache: idsRes.fromCache,
    isStale: idsRes.isStale,
    warning: idsRes.warning,
  };
}
