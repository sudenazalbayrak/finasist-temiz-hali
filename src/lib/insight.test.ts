import { describe, expect, it } from 'vitest';
import {
  detectAnomalies,
  generateRuleInsights,
  insightCardSchema,
  validateInsightNumbers,
} from './insight';

describe('harcama içgörüleri', () => {
  it('tek devasa işlem için anomaliyi tespit eder', () => {
    const anomalies = detectAnomalies([
      { amount: 1000, date: new Date('2026-12-01'), categoryName: 'Market' },
      { amount: 1100, date: new Date('2026-12-02'), categoryName: 'Market' },
      { amount: 1200, date: new Date('2026-12-03'), categoryName: 'Market' },
      { amount: 1300, date: new Date('2026-12-04'), categoryName: 'Market' },
      { amount: 900, date: new Date('2026-12-05'), categoryName: 'Market' },
      { amount: 950, date: new Date('2026-12-06'), categoryName: 'Market' },
      { amount: 1050, date: new Date('2026-12-07'), categoryName: 'Market' },
      { amount: 1150, date: new Date('2026-12-08'), categoryName: 'Market' },
      { amount: 100000, date: new Date('2026-12-20'), categoryName: 'Eğlence' },
    ]);
    expect(anomalies).toHaveLength(1);
    expect(anomalies[0]!.amount).toBe(100000);
  });

  it('tüm işlemler aynı tutardaysa anomali üretmez', () => {
    const anomalies = detectAnomalies([
      { amount: 5000, date: new Date('2026-12-01'), categoryName: 'Market' },
      { amount: 5000, date: new Date('2026-12-02'), categoryName: 'Market' },
      { amount: 5000, date: new Date('2026-12-03'), categoryName: 'Market' },
    ]);
    expect(anomalies).toEqual([]);
  });

  it('az veri için sade yedek içgörü üretir', () => {
    const cards = generateRuleInsights({
      currentExpense: 0,
      previousExpense: 0,
      categories: [],
      anomalies: [],
      hasEnoughData: false,
      subscriptions: [],
    });
    expect(cards).toHaveLength(1);
    expect(cards[0]!.title.length).toBeGreaterThan(0);
  });

  it('Zod şemasını uygular ve uyuşmayan rakamı reddeder', () => {
    const valid = {
      kind: 'KATEGORI' as const,
      title: 'En yüksek harcama alanınız',
      description: 'Market kategorisi en büyük harcama alanı görünüyor.',
      metric: '1.000,00 ₺',
      recommendation: 'Aylık bir harcama sınırı belirleyebilirsiniz.',
      source: 'KURAL' as const,
    };
    expect(insightCardSchema.safeParse(valid).success).toBe(true);
    expect(validateInsightNumbers(valid, ['2.000,00 ₺'])).toBe(false);
  });
});
