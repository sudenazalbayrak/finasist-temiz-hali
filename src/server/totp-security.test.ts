import { afterEach, describe, expect, it, vi } from 'vitest';
import { generate } from 'otplib';

vi.mock('server-only', () => ({}));

import {
  createBackupCodes,
  createTotpSecret,
  decryptTotpSecret,
  encryptTotpSecret,
  hashBackupCode,
  isValidTotp,
} from '@/server/totp-security';

describe('TOTP security helpers', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('encrypts the authenticator secret and can decrypt it', () => {
    vi.stubEnv('TOTP_ENC_KEY', Buffer.alloc(32, 7).toString('base64'));
    const secret = createTotpSecret();
    const encrypted = encryptTotpSecret(secret);

    expect(encrypted).not.toContain(secret);
    expect(decryptTotpSecret(encrypted)).toBe(secret);
  });

  it('rejects a changed encryption key and malformed ciphertext', () => {
    vi.stubEnv('TOTP_ENC_KEY', Buffer.alloc(32, 7).toString('base64'));
    const encrypted = encryptTotpSecret('test-secret');
    vi.stubEnv('TOTP_ENC_KEY', Buffer.alloc(32, 8).toString('base64'));

    expect(() => decryptTotpSecret(encrypted)).toThrow();
    expect(() => decryptTotpSecret('broken')).toThrow();
  });

  it('accepts the current six digit TOTP and rejects malformed codes', async () => {
    vi.stubEnv('TOTP_ENC_KEY', Buffer.alloc(32, 7).toString('base64'));
    const secret = createTotpSecret();
    const token = await generate({ secret });

    expect(await isValidTotp(secret, token)).toBe(true);
    expect(await isValidTotp(secret, 'abc123')).toBe(false);
  });

  it('creates eight unique backup codes and stores only their hashes', () => {
    const backupCodes = createBackupCodes();

    expect(backupCodes).toHaveLength(8);
    expect(new Set(backupCodes.map(({ code }) => code)).size).toBe(8);
    for (const { code, codeHash } of backupCodes) {
      expect(codeHash).toBe(hashBackupCode(code));
      expect(codeHash).not.toBe(code);
    }
  });
});
