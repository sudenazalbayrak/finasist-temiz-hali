import { describe, expect, it } from 'vitest';
import { createInstallmentAmounts, createInstallmentDates } from './installment-plan';

describe('taksit planı', () => {
  it('1000 TL borcu kuruş farkıyla son taksitte kapatır', () => {
    expect(createInstallmentAmounts(100000, 3)).toEqual([33333, 33333, 33334]);
  });

  it('tek taksit ve 120 taksit sınırlarını destekler', () => {
    expect(createInstallmentAmounts(1000, 1)).toEqual([1000]);
    expect(createInstallmentAmounts(12000, 120)).toHaveLength(120);
  });

  it('ay sonu 31. günü kısa aylara taşımadan günceller', () => {
    const dates = createInstallmentDates('2026-01-31', 3);
    expect(dates.map((date) => date.toISOString().slice(0, 10))).toEqual([
      '2026-01-31',
      '2026-02-28',
      '2026-03-31',
    ]);
  });
});
