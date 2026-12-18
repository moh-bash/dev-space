import { z } from 'zod';
import { fetchWithCache, type IntegrationResult } from '../client';

const DEVTO_TTL_MS = 30 * 60 * 1000;

export const DevArticleSchema = z.object({
  id: z.number(),
  title: z.string(),
  description: z.string().optional().default(''),
  url: z.string(),
  published_at: z.string(),
  reading_time_minutes: z.number().optional().default(1),
  positive_reactions_count: z.number().optional().default(0),
  comments_count: z.number().optional().default(0),
  tag_list: z.array(z.string()).optional().default([]),
  user: z.object({
    name: z.string(),
    username: z.string(),
  }),
});

export type DevArticle = z.infer<typeof DevArticleSchema>;

export async function fetchDevArticles(
  options: { tag?: string; topDays?: number; perPage?: number } = {},
  forceRefresh = false,
): Promise<IntegrationResult<DevArticle[]>> {
  const { tag = '', topDays = 7, perPage = 10 } = options;
  const params = new URLSearchParams();
  params.set('per_page', String(Math.min(perPage, 20)));
  if (tag.trim() && tag.toLowerCase() !== 'all') {
    params.set('tag', tag.trim().toLowerCase());
  }
  if (topDays > 0) {
    params.set('top', String(topDays));
  }

  const url = `https://dev.to/api/articles?${params.toString()}`;
  return fetchWithCache({
    key: `devto:${tag || 'all'}:${topDays}:${perPage}`,
    url,
    ttlMs: DEVTO_TTL_MS,
    schema: z.array(DevArticleSchema),
    forceRefresh,
  });
}
