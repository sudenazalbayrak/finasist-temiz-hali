import { describe, expect, it } from 'vitest';
import { getPasswordResetReply, isPasswordResetUsable } from '@/lib/password-reset-security';

describe('password reset protections', () => {
  const now = new Date('2026-12-19T12:00:00.000Z');

  it('accepts an unused reset link before its expiry', () => {
    expect(
      isPasswordResetUsable(
        { expiresAt: new Date(now.getTime() + 30 * 60 * 1000), usedAt: null },
        now,
      ),
    ).toBe(true);
  });

  it('rejects expired and already-used links', () => {
    expect(isPasswordResetUsable({ expiresAt: now, usedAt: null }, now)).toBe(false);
    expect(
      isPasswordResetUsable({
        expiresAt: new Date(now.getTime() + 30 * 60 * 1000),
        usedAt: new Date(now.getTime() - 1_000),
      }, now),
    ).toBe(false);
  });

  it('returns the same public message for every reset request', () => {
    expect(getPasswordResetReply()).toEqual(getPasswordResetReply());
  });
});
