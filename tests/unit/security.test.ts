import { describe, expect, it } from 'vitest';
import { sanitizeExternalUrl, validateApiExplorerUrl } from '@/src/lib/security';

describe('Security & URL Validation', () => {
  it('blocks localhost, loopback, private IPv4, and link-local metadata URLs in API Explorer', () => {
    expect(validateApiExplorerUrl('http://localhost:3000/api').valid).toBe(false);
    expect(validateApiExplorerUrl('http://localhost./api').valid).toBe(false);
    expect(validateApiExplorerUrl('http://sub.localhost./api').valid).toBe(false);
    expect(validateApiExplorerUrl('http://127.0.0.1:8080/health').valid).toBe(false);
    expect(validateApiExplorerUrl('http://169.254.169.254/latest/meta-data/').valid).toBe(false);
    expect(validateApiExplorerUrl('http://10.0.0.5/internal').valid).toBe(false);
    expect(validateApiExplorerUrl('http://192.168.1.1/admin').valid).toBe(false);
    expect(validateApiExplorerUrl('http://172.16.0.1/').valid).toBe(false);
    expect(validateApiExplorerUrl('https://service.local./test').valid).toBe(false);
    expect(validateApiExplorerUrl('https://internal-api.internal/v1').valid).toBe(false);
  });

  it('blocks IPv6 loopback, ULA, link-local, and IPv4-mapped IPv6 bypasses', () => {
    expect(validateApiExplorerUrl('http://[::1]:8080/').valid).toBe(false);
    expect(validateApiExplorerUrl('http://[0:0:0:0:0:0:0:1]/').valid).toBe(false);
    expect(validateApiExplorerUrl('http://[::ffff:127.0.0.1]/').valid).toBe(false);
    expect(validateApiExplorerUrl('http://[::ffff:169.254.169.254]/latest').valid).toBe(false);
    expect(validateApiExplorerUrl('http://[::ffff:7f00:1]/').valid).toBe(false);
    expect(validateApiExplorerUrl('http://[fe80::1]/').valid).toBe(false);
    expect(validateApiExplorerUrl('http://[fd12:3456::1]/').valid).toBe(false);
  });

  it('blocks embedded credentials and obfuscated numeric/hex/octal IPv4 hostnames', () => {
    expect(validateApiExplorerUrl('https://user:secret@api.github.com').valid).toBe(false);
    expect(validateApiExplorerUrl('http://2130706433/').valid).toBe(false);
    expect(validateApiExplorerUrl('http://0x7f000001/').valid).toBe(false);
    expect(validateApiExplorerUrl('http://0177.0.0.1/').valid).toBe(false);
  });

  it('rejects non-HTTP protocols', () => {
    expect(validateApiExplorerUrl('file:///etc/passwd').valid).toBe(false);
    expect(validateApiExplorerUrl('javascript:alert(1)').valid).toBe(false);
    expect(validateApiExplorerUrl('ftp://example.com/file').valid).toBe(false);
  });

  it('allows valid public HTTPS and HTTP URLs', () => {
    const res = validateApiExplorerUrl('https://api.github.com/repos/vitejs/vite');
    expect(res.valid).toBe(true);
    expect(res.normalizedUrl).toBe('https://api.github.com/repos/vitejs/vite');
  });

  it('sanitizes external links to block javascript: URLs', () => {
    expect(sanitizeExternalUrl('javascript:alert(1)')).toBe('#');
    expect(sanitizeExternalUrl('data:text/html,<script>alert(1)</script>')).toBe('#');
    expect(sanitizeExternalUrl('https://react.dev')).toBe('https://react.dev');
    expect(sanitizeExternalUrl('github.com')).toBe('https://github.com');
  });
});
