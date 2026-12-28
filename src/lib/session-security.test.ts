import { describe, expect, it } from 'vitest';
import { createSessionToken, hashSessionToken, isSafeNextPath } from './session-security';

describe('oturum güvenliği', () => {
  it('256 bit rastgele token üretir ve veritabanında kullanılacak özeti ayırır', () => {
    const token = createSessionToken();
    const tokenBytes = Buffer.from(token, 'base64url');
    const tokenHash = hashSessionToken(token);

    expect(tokenBytes).toHaveLength(32);
    expect(tokenHash).toMatch(/^[a-f0-9]{64}$/);
    expect(tokenHash).not.toBe(token);
    expect(hashSessionToken(token)).toBe(tokenHash);
  });

  it('yalnızca aynı uygulamadaki güvenli yönlendirme yollarını kabul eder', () => {
    expect(isSafeNextPath('/islemler')).toBe(true);
    expect(isSafeNextPath('//kotu.site')).toBe(false);
    expect(isSafeNextPath('/\\kotu.site')).toBe(false);
    expect(isSafeNextPath('https://kotu.site')).toBe(false);
    expect(isSafeNextPath(null)).toBe(false);
  });
});
