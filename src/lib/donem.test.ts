import { describe, expect, it } from 'vitest';
import { donemAraligi, istanbulTarihAnahtari } from './donem';

describe('donemAraligi', () => {
  const reference = new Date('2026-12-20T21:30:00.000Z');

  it('gunun Istanbul tarihine gore sinirlarini hesaplar', () => {
    const range = donemAraligi('gun', 0, reference);
    expect(range.start.toISOString()).toBe('2026-12-21T00:00:00.000Z');
    expect(range.end.toISOString()).toBe('2026-12-22T00:00:00.000Z');
  });

  it('23:30 Istanbul kaydini dogru gunun araligina yerlestirir', () => {
    const range = donemAraligi('gun', 0, new Date('2026-12-20T20:30:00.000Z'));
    expect(range.start.toISOString()).toBe('2026-12-20T00:00:00.000Z');
  });

  it('haftayi Pazartesi gununden sonraki Pazartesiye kadar hesaplar', () => {
    const range = donemAraligi('hafta', 0, reference);
    expect(range.start.toISOString()).toBe('2026-12-21T00:00:00.000Z');
    expect(range.end.toISOString()).toBe('2026-12-28T00:00:00.000Z');
  });

  it('ay ve yil baslangiclarini yil gecisinde dogru hesaplar', () => {
    expect(donemAraligi('ay', 1, reference).start.toISOString()).toBe('2027-01-01T00:00:00.000Z');
    expect(donemAraligi('yil', -1, reference).start.toISOString()).toBe('2025-01-01T00:00:00.000Z');
  });

  it('artik yil ve 29 Subat sinirlarini hesaplar', () => {
    const range = donemAraligi('ay', 0, new Date('2028-02-29T10:00:00.000Z'));
    expect(range.start.toISOString()).toBe('2028-02-01T00:00:00.000Z');
    expect(range.end.toISOString()).toBe('2028-03-01T00:00:00.000Z');
  });

  it('gece yarisi civarinda Istanbul tarih anahtarini UTC tarihinden ayirir', () => {
    expect(istanbulTarihAnahtari(new Date('2026-12-31T21:30:00.000Z'))).toBe('2027-01-01');
  });
});
