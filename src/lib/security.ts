/**
 * Validates that an external link URL uses safe http/https protocol.
 */
export function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function sanitizeExternalUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return '#';
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  return isSafeHttpUrl(withProtocol) ? withProtocol : '#';
}

export interface ApiUrlValidationResult {
  valid: boolean;
  reason?: string;
  normalizedUrl?: string;
}

const PRIVATE_IPV4_RANGES = [
  /^127\./,
  /^10\./,
  /^0\./,
  /^169\.254\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^100\.(6[4-9]|[7-9]\d|1[0-1]\d|12[0-7])\./,
];

/**
 * Validates target URLs for the API Explorer.
 * Restricts protocols to http/https, blocks embedded credentials, and blocks
 * loopback, private network, link-local metadata, and local-domain hostnames.
 */
export function validateApiExplorerUrl(rawUrl: string): ApiUrlValidationResult {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, reason: 'Please enter a request URL.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, reason: 'Invalid URL format. Include https:// or http://.' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return {
      valid: false,
      reason: `Unsupported protocol "${parsed.protocol}". Only HTTP and HTTPS are allowed.`,
    };
  }

  if (parsed.username || parsed.password) {
    return {
      valid: false,
      reason: 'Embedded username/password credentials in request URLs are not permitted.',
    };
  }

  const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.+$/, '');

  if (!hostname) {
    return { valid: false, reason: 'URL must include a valid hostname.' };
  }

  // Extract embedded IPv4 from IPv4-mapped / IPv4-compatible IPv6 addresses (e.g. ::ffff:127.0.0.1 or ::ffff:7f00:1)
  const mappedIpv4Match = hostname.match(/^(?:0{0,4}:){0,5}(?:0{0,4}|ffff):(\d+\.\d+\.\d+\.\d+)$/i);
  if (mappedIpv4Match) {
    const innerIp = mappedIpv4Match[1];
    for (const pattern of PRIVATE_IPV4_RANGES) {
      if (pattern.test(innerIp)) {
        return {
          valid: false,
          reason: 'Requests to private, loopback, or link-local IP addresses are blocked.',
        };
      }
    }
  }

  // Normalize fully expanded IPv6 loopback / unspecified forms or ::ffff:7f00:1 hex form
  const isExpandedIpv6Loopback =
    /^0{1,4}(?::0{1,4}){6}:0{0,3}1$/.test(hostname) || /^0{1,4}(?::0{1,4}){7}$/.test(hostname);
  const isHexMappedLoopbackOrPrivate =
    /^(?:0{0,4}:){0,5}ffff:(?:7f[0-9a-f]{2}|0?a[0-9a-f]{2}|a9fe|c0a8|ac1[0-9a-f]|64[4-7][0-9a-f]):[0-9a-f]{1,4}$/i.test(
      hostname,
    );

  if (
    hostname === 'localhost' ||
    hostname === '::1' ||
    hostname === '::' ||
    isExpandedIpv6Loopback ||
    isHexMappedLoopbackOrPrivate ||
    hostname.startsWith('::ffff:') ||
    hostname.startsWith('fc') ||
    hostname.startsWith('fd') ||
    hostname.startsWith('fe80') ||
    hostname.endsWith('.local') ||
    hostname.endsWith('.internal') ||
    hostname.endsWith('.localhost')
  ) {
    return {
      valid: false,
      reason: 'Requests to localhost, loopback, or private internal hostnames are blocked for security.',
    };
  }

  for (const pattern of PRIVATE_IPV4_RANGES) {
    if (pattern.test(hostname)) {
      return {
        valid: false,
        reason: 'Requests to private, loopback, or link-local IP addresses are blocked.',
      };
    }
  }

  // Block numeric-only, hex, or octal-prefixed IPv4 obfuscations (e.g. 2130706433, 0x7f000001, 0177.0.0.1)
  if (
    /^(0x[0-9a-f]+|\d+)$/i.test(hostname) ||
    /^(?:0[0-7]+|\d+)(?:\.(?:0[0-7]+|\d+)){3}$/.test(hostname) && /(?:^|\.)0[0-7]+/.test(hostname)
  ) {
    return {
      valid: false,
      reason: 'Obfuscated numeric, octal, or hexadecimal IP hostnames are not permitted.',
    };
  }

  return { valid: true, normalizedUrl: parsed.toString() };
}

export function generateId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}
