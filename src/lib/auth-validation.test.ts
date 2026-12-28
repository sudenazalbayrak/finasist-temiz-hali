import { describe, expect, it } from 'vitest';
import { loginSchema, normalizeEmail, registrationSchema } from './auth-validation';
import { getPasswordStrength, isCommonPassword } from './password-policy';

describe('kimlik doğrulama girdileri', () => {
  it('e-posta adresini kırpar ve küçük harfe çevirir', () => {
    expect(normalizeEmail('  DENEME@ORNEK.COM  ')).toBe('deneme@ornek.com');
  });

  it('aynı adrese ilişkin farklı harf büyüklüklerini eşitler', () => {
    expect(loginSchema.parse({ email: 'Kisi@Ornek.com', password: 'uzun bir sifre' }).email).toBe(
      'kisi@ornek.com',
    );
  });

  it('10 karakterden kısa ve yaygın şifreleri reddeder', () => {
    const shortPassword = registrationSchema.safeParse({
      name: 'Ada',
      email: 'ada@example.com',
      password: 'kisa',
      privacyNoticeRead: 'on',
      financialDataConsent: false,
    });
    const commonPassword = registrationSchema.safeParse({
      name: 'Ada',
      email: 'ada@example.com',
      password: 'P@ssw0rd123',
      privacyNoticeRead: 'on',
      financialDataConsent: false,
    });

    expect(shortPassword.success).toBe(false);
    expect(commonPassword.success).toBe(false);
    expect(isCommonPassword('qwerty123')).toBe(true);
  });

  it('çok uzun e-posta ve şifreyi sınırlarda durdurur', () => {
    expect(
      loginSchema.safeParse({ email: `${'a'.repeat(10_000)}@example.com`, password: 'x'.repeat(10_000) })
        .success,
    ).toBe(false);
  });

  it('şifre gücünü sade Türkçe etiketlerle açıklar', () => {
    expect(getPasswordStrength('123456')).toBe('zayıf');
    expect(getPasswordStrength('Uzunamaorta2026')).toBe('orta');
    expect(getPasswordStrength('Güçlü!BirŞifre2026')).toBe('iyi');
  });

  it('aydınlatma okumasını zorunlu, açık rızayı ayrı bir seçim olarak doğrular', () => {
    const commonFields = {
      name: 'Ada',
      email: 'ada@example.com',
      password: 'Güçlü!BirŞifre2026',
    };

    expect(
      registrationSchema.safeParse({
        ...commonFields,
        privacyNoticeRead: 'on',
        financialDataConsent: false,
      }).success,
    ).toBe(true);
    expect(
      registrationSchema.safeParse({
        ...commonFields,
        privacyNoticeRead: '',
        financialDataConsent: true,
      }).success,
    ).toBe(false);
  });
});
