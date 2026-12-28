import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';
import { proxy } from '@/proxy';

describe('production security headers', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('sets nonce-based CSP without unsafe inline or eval directives', () => {
    vi.stubEnv('NODE_ENV', 'production');
    const response = proxy(new NextRequest('https://finasist.test/giris'));
    const policy = response.headers.get('Content-Security-Policy') ?? '';

    expect(policy).toContain("'nonce-");
    expect(policy).not.toContain('unsafe-inline');
    expect(policy).not.toContain('unsafe-eval');
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(response.headers.get('X-Frame-Options')).toBe('DENY');
    expect(response.headers.get('Strict-Transport-Security')).toContain('max-age=');
  });
});
