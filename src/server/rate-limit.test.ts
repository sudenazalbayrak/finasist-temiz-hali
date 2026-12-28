import { afterEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  queryRaw: vi.fn(),
  deleteMany: vi.fn(),
}));

vi.mock('@/server/db', () => ({
  db: {
    $queryRaw: mocks.queryRaw,
    authRateLimit: { deleteMany: mocks.deleteMany },
  },
}));

import { reserveRateLimitAttempt } from '@/server/rate-limit';

describe('rate limit attempt boundaries', () => {
  afterEach(() => {
    mocks.queryRaw.mockReset();
    mocks.deleteMany.mockReset();
  });

  it('allows the configured final attempt and rejects the next one', async () => {
    mocks.queryRaw.mockResolvedValueOnce([{ attempts: 5 }]).mockResolvedValueOnce([{ attempts: 6 }]);

    await expect(
      reserveRateLimitAttempt({ scope: 'test', identity: 'user', limit: 5, windowMs: 60_000 }),
    ).resolves.toBe(true);
    await expect(
      reserveRateLimitAttempt({ scope: 'test', identity: 'user', limit: 5, windowMs: 60_000 }),
    ).resolves.toBe(false);
  });

  it('fails closed if the rate-limit query returns no row', async () => {
    mocks.queryRaw.mockResolvedValueOnce([]);

    await expect(
      reserveRateLimitAttempt({ scope: 'test', identity: 'user', limit: 5, windowMs: 60_000 }),
    ).resolves.toBe(false);
  });
});
