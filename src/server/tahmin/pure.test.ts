import { describe, expect, it } from 'vitest';
import {
  borcYukuSeviyesi,
  hesaplaAySonuBakiyesi,
  hesaplaGiderTahmini,
  hesaplaGelirTahmini,
  riskAnalizi,
  trimlenmisOrtalama,
} from '@/server/tahmin/pure';

describe('finansal tahmin hesapları', () => {
  it('düzensiz gelirin ortalamasını düzenli gelirle birleştirir', () => {
    const result = hesaplaGelirTahmini({
      regularIncome: 30_000,
      monthlyData: [
        { month: '2026-09', income: 35_000, expense: 20_000 },
        { month: '2026-10', income: 32_000, expense: 22_000 },
        { month: '2026-11', income: 40_000, expense: 25_000 },
      ],
    });
    expect(result.likely).toBe(35_000);
  });

  it('bilinen kesin giderleri hareketli ortalamaya ekler', () => {
    const result = hesaplaGiderTahmini({
      knownFixedExpenses: 15_000,
      monthlyData: [
        { month: '2026-09', income: 30_000, expense: 20_000 },
        { month: '2026-10', income: 30_000, expense: 22_000 },
        { month: '2026-11', income: 30_000, expense: 28_000 },
      ],
    });
    expect(result.likely).toBe(22_000);
  });

  it('tek seferlik çok büyük gideri kırpılmış ortalamayla azaltır', () => {
    expect(trimlenmisOrtalama([100, 110, 120, 10_000])).toBe(115);
  });

  it('ay sonu bakiyesinde olası, en iyi ve en kötü aralık hesaplar', () => {
    expect(hesaplaAySonuBakiyesi({
      currentBalance: 5_000,
      income: { best: 32_000, likely: 30_000, worst: 27_000 },
      expense: { best: 20_000, likely: 23_000, worst: 26_000 },
      upcomingPayments: 2_000,
    })).toEqual({ best: 15_000, likely: 10_000, worst: 4_000 });
  });
});

describe('risk eşikleri', () => {
  it('tam yüzde 30 orta, yüzde 50 orta seviyedir', () => {
    expect(borcYukuSeviyesi(30_000, 100_000).level).toBe('Orta');
    expect(borcYukuSeviyesi(50_000, 100_000).level).toBe('Orta');
  });

  it('yüzde 50 üzerini yüksek, altında düşük olarak sınıflandırır', () => {
    expect(borcYukuSeviyesi(50_001, 100_000).level).toBe('Yuksek');
    expect(borcYukuSeviyesi(29_999, 100_000).level).toBe('Dusuk');
  });

  it('gelir yokken sıfıra bölmez ve negatif bakiyeyi yüksek risk yapar', () => {
    expect(borcYukuSeviyesi(1_000, 0).level).toBe('Yuksek');
    expect(riskAnalizi({
      debtLevel: 'Dusuk',
      debtReason: '',
      endingBalanceLikely: -1,
      emergencyMonths: null,
      concentratedPayment: false,
      concentratedPaymentReason: '',
    }).level).toBe('Yuksek');
  });

  it('tam sıfır ay sonu bakiyesinde orta risk üretir', () => {
    expect(riskAnalizi({
      debtLevel: 'Dusuk',
      debtReason: '',
      endingBalanceLikely: 0,
      emergencyMonths: null,
      concentratedPayment: false,
      concentratedPaymentReason: '',
    }).level).toBe('Orta');
  });
});
