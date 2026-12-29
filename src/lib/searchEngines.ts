export interface BuiltInSearchEngine {
  id: string;
  name: string;
  shortLabel: string;
  urlTemplate: string;
  description: string;
  accentHex: string;
  isCustom: false;
}

export interface CustomSearchEngine {
  id: string;
  name: string;
  shortLabel: string;
  urlTemplate: string;
  order: number;
  createdAt: number;
  isCustom: true;
}

export type AnySearchEngine = BuiltInSearchEngine | CustomSearchEngine;

export const BUILT_IN_SEARCH_ENGINES: BuiltInSearchEngine[] = [
  {
    id: 'google',
    name: 'Google',
    shortLabel: 'Google',
    urlTemplate: 'https://www.google.com/search?q={query}',
    description: 'General web and developer search',
    accentHex: '#4285F4',
    isCustom: false,
  },
  {
    id: 'duckduckgo',
    name: 'DuckDuckGo',
    shortLabel: 'DDG',
    urlTemplate: 'https://duckduckgo.com/?q={query}',
    description: 'Privacy-first web search',
    accentHex: '#DE5833',
    isCustom: false,
  },
  {
    id: 'bing',
    name: 'Bing',
    shortLabel: 'Bing',
    urlTemplate: 'https://www.bing.com/search?q={query}',
    description: 'Microsoft web & code search',
    accentHex: '#00809D',
    isCustom: false,
  },
  {
    id: 'brave',
    name: 'Brave Search',
    shortLabel: 'Brave',
    urlTemplate: 'https://search.brave.com/search?q={query}',
    description: 'Independent search index',
    accentHex: '#FB542B',
    isCustom: false,
  },
  {
    id: 'ecosia',
    name: 'Ecosia',
    shortLabel: 'Ecosia',
    urlTemplate: 'https://www.ecosia.org/search?q={query}',
    description: 'Climate-positive web search',
    accentHex: '#3C8D40',
    isCustom: false,
  },
  {
    id: 'startpage',
    name: 'Startpage',
    shortLabel: 'Startpage',
    urlTemplate: 'https://www.startpage.com/sp/search?query={query}',
    description: 'Private proxy results',
    accentHex: '#6573FF',
    isCustom: false,
  },
];

export interface TemplateValidationResult {
  valid: boolean;
  reason?: string;
}

const PRIVATE_HOST_PATTERNS = [
  /^127\./,
  /^10\./,
  /^0\./,
  /^169\.254\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^100\.(6[4-9]|[7-9]\d|1[0-1]\d|12[0-7])\./,
];

/**
 * Validates a custom search engine URL template:
 * - Must use HTTPS
 * - Must include the {query} placeholder
 * - Must not contain embedded credentials or target local/private hosts
 */
export function validateSearchUrlTemplate(template: string): TemplateValidationResult {
  const trimmed = template.trim();
  if (!trimmed) {
    return { valid: false, reason: 'Please enter a search URL template.' };
  }
  if (!trimmed.includes('{query}')) {
    return {
      valid: false,
      reason: 'Template must include the {query} placeholder (for example: https://example.com/search?q={query}).',
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed.replace(/\{query\}/g, 'devspace-test'));
  } catch {
    return { valid: false, reason: 'Please enter a valid HTTPS URL template.' };
  }

  if (parsed.protocol !== 'https:') {
    return { valid: false, reason: 'Custom search engine templates must use HTTPS (https://).' };
  }

  if (parsed.username || parsed.password) {
    return { valid: false, reason: 'URL credentials are not allowed in search templates.' };
  }

  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.+$/, '');
  if (
    !hostname ||
    hostname === 'localhost' ||
    hostname === '::1' ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.localhost') ||
    hostname.endsWith('.internal') ||
    PRIVATE_HOST_PATTERNS.some((re) => re.test(hostname))
  ) {
    return { valid: false, reason: 'Local or private network URLs are not permitted.' };
  }

  return { valid: true };
}

/**
 * Safely substitutes the URL-encoded query into a validated search template.
 */
export function buildSearchUrl(urlTemplate: string, rawQuery: string): string | null {
  const query = rawQuery.trim();
  if (!query) return null;
  if (!urlTemplate.includes('{query}')) return null;

  const encoded = encodeURIComponent(query);
  const candidate = urlTemplate.replace(/\{query\}/g, encoded);

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function getAllSearchEngines(customEngines: CustomSearchEngine[]): AnySearchEngine[] {
  const sortedCustom = [...customEngines].sort((a, b) => a.order - b.order);
  return [...BUILT_IN_SEARCH_ENGINES, ...sortedCustom];
}

export function resolveSearchEngine(
  engineId: string | undefined,
  customEngines: CustomSearchEngine[],
): AnySearchEngine {
  const all = getAllSearchEngines(customEngines);
  return all.find((e) => e.id === engineId) ?? BUILT_IN_SEARCH_ENGINES[0];
}
