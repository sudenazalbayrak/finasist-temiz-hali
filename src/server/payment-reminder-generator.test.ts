import { describe, expect, it } from 'vitest';
import { isQuietHour } from '@/server/payment-reminder-generator';

describe('ödeme hatırlatma zamanı', () => {
  it('normal saat aralığında sessiz saati doğru uygular', () => {
    expect(isQuietHour('22:00', '07:00', new Date('2026-12-20T20:30:00Z'))).toBe(true);
  });

  it('sessiz saat dışında bildirim üretimine izin verir', () => {
    expect(isQuietHour('22:00', '07:00', new Date('2026-12-20T12:30:00Z'))).toBe(false);
  });

  it('sessiz saat tanımsızsa bildirim üretimine izin verir', () => {
    expect(isQuietHour(null, null, new Date())).toBe(false);
  });
});
