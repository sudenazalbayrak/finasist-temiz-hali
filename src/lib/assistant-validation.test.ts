import { describe, expect, it } from 'vitest';
import { validateAnswerNumbers } from '@/lib/assistant-validation';
import { kategoriSchema, formatTryKurus } from '@/server/assistant-tools';

describe('asistan doğrulaması', () => {
  it('araç çıktısında olmayan tutarı reddeder', () => {
    expect(validateAnswerNumbers('Gideriniz 999,99 TL.', 'Gideriniz 125,50 TL')).toBe(false);
  });

  it('araç çıktısıyla aynı tutarı kabul eder', () => {
    expect(validateAnswerNumbers('Gideriniz 125,50 TL.', 'Gideriniz 125,50 TL')).toBe(true);
  });

  it('kategori girdisini Zod ile doğrular', () => {
    expect(kategoriSchema.safeParse({ categoryName: 'Market' }).success).toBe(true);
    expect(kategoriSchema.safeParse({ categoryName: '' }).success).toBe(false);
  });

  it('kuruşları TL formatında biçimler', () => {
    expect(formatTryKurus(12550)).toContain('125');
  });

  it('TL sembollü tutarı doğrular', () => {
    expect(validateAnswerNumbers('Harcanan tutar 125,50 TL.', 'harcanan: 125,50 TL')).toBe(true);
  });

  it('geçersiz tarihi reddeder', () => {
    expect(kategoriSchema.safeParse({ categoryName: 'Market', start: '2026-99-99' }).success).toBe(false);
  });
});
