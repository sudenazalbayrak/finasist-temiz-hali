import { afterEach, describe, expect, it } from 'vitest';
import { getEnv } from './env';

const originalEnv = { ...process.env };

afterEach(() => {
  process.env = { ...originalEnv };
});

describe('getEnv', () => {
  it('üretimde eksik sırları anlaşılır biçimde reddeder', () => {
    process.env = {
      NODE_ENV: 'production',
      DATABASE_URL: 'postgresql://user:pass@localhost:5432/finasist',
      APP_URL: 'https://finasist.example',
    };

    expect(() => getEnv()).toThrow(/Üretim ortam ayarları eksik veya geçersiz/);
  });

  it('doğru üretim değerlerini kabul eder', () => {
    process.env = {
      NODE_ENV: 'production',
      DATABASE_URL: 'postgresql://user:pass@localhost:5432/finasist',
      APP_URL: 'https://finasist.example',
      SESSION_SECRET: 'x'.repeat(32),
      TOTP_ENC_KEY: 'y'.repeat(32),
      CRON_SECRET: 'z'.repeat(32),
      RECURRING_TASK_SECRET: 'a'.repeat(32),
      UNSUBSCRIBE_SECRET: 'b'.repeat(32),
      SMTP_HOST: 'smtp.example',
      SMTP_PORT: '587',
      SMTP_FROM: 'FinAsist <no-reply@finasist.example>',
    };

    expect(getEnv().APP_URL).toBe('https://finasist.example');
  });
});
