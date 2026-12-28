import { describe, expect, it } from 'vitest';
import { secretsMatch } from '@/server/request-security';

describe('secretsMatch', () => {
  it('matches equal secrets and rejects different values and lengths', () => {
    expect(secretsMatch('secret', 'secret')).toBe(true);
    expect(secretsMatch('secret', 'secreT')).toBe(false);
    expect(secretsMatch('short', 'long-secret')).toBe(false);
  });
});
