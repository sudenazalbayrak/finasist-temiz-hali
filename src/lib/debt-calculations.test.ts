import { describe, expect, it } from 'vitest';
import { getDebtProgress, getOverdueDays } from './debt-calculations';

describe('borç hesapları', () => {
  it('vadesi geçmiş ilk taksiti gecikme günleriyle gösterir', () => {
    expect(getOverdueDays('2026-12-18', new Date('2026-12-20T12:00:00Z'))).toBe(2);
  });

  it('ödeme ilerlemesini yüzde olarak hesaplar', () => {
    expect(getDebtProgress(3, 1)).toBe(33);
  });

  it('tüm taksitler ödendiğinde ilerleme yüzde 100 olur', () => {
    expect(getDebtProgress(3, 3)).toBe(100);
  });
});
