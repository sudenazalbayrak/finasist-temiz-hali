import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { ReportResult } from '@/server/report-actions';
import { createReportCsv, formatTryKurus, reportCsvCell, reportCsvRow } from '@/lib/report-export';
import { generateReportPdf } from '@/lib/report-pdf';

function createReport(overrides: Partial<ReportResult> = {}): ReportResult {
  return {
    periodLabel: 'Aralık 2026',
    start: '2026-12-01',
    end: '2026-12-31',
    income: 200000,
    expense: 123456,
    net: 76544,
    categories: [
      { name: 'İstanbul Şubesi; Eğitim', amount: 123456, count: 1, percent: 100, color: '#1D4ED8' },
    ],
    trend: [{ label: 'Ara 2026', income: 200000, expense: 123456 }],
    netSavings: [{ label: 'Ara 2026', income: 76544, expense: 0 }],
    debtRemaining: 50000,
    debtMonthly: 10000,
    debtOverdue: 0,
    debtSchedule: [
      { name: 'Taksitli alışveriş', dueDate: '2026-12-15', amount: 10000, paid: false },
    ],
    budgets: [{ name: 'Eğitim', limit: 150000, spent: 123456, percent: 82 }],
    insights: ['İstanbul için dönem özeti.'],
    ...overrides,
  };
}

describe('report export', () => {
  it('Excel formül enjeksiyonuna karşı hücreleri kaçırır', () => {
    expect(reportCsvCell('=TOPLA(A1:A2)')).toBe('"\'=TOPLA(A1:A2)"');
    expect(reportCsvCell('+1')).toBe('"\'+1"');
    expect(reportCsvCell('@komut')).toBe('"\'@komut"');
    expect(reportCsvCell('-10')).toBe('"\'-10"');
  });

  it('CSV satırlarını Türkçe ayracıyla oluşturur', () => {
    expect(reportCsvRow(['Kategori', 'Tutar']).replace('\r\n', '')).toBe('"Kategori";"Tutar"');
  });

  it('kuruşları Türkçe TL biçiminde gösterir', () => {
    expect(formatTryKurus(12345)).toContain('123,45');
  });

  it('CSV dosyasında BOM, Türkçe karakter ve ondalık virgülü korur', () => {
    const csv = createReportCsv(createReport());
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain(';');
    expect(csv).toContain('"İstanbul Şubesi; Eğitim"');
    expect(csv).toContain('1.234,56');
  });

  it('Türkçe karakterli metinleri gömülü fontla PDF içine yazar', () => {
    const fontPath = join(
      process.cwd(),
      'node_modules',
      'next',
      'dist',
      'compiled',
      '@vercel',
      'og',
      'Geist-Regular.ttf',
    );
    const fontBase64 = readFileSync(fontPath).toString('base64');
    const pdf = generateReportPdf(createReport(), fontBase64);
    const content = Buffer.from(pdf).toString('latin1');

    expect(content.startsWith('%PDF-')).toBe(true);
    expect(content).toContain('beginbfchar');
    expect(content).toContain('<0130>');
    expect(content).toContain('<015e>');
    expect(content).toContain('<011f>');
    expect(content).toContain('<00fc>');
  });

  it('PDF’de uzun metinleri satırlara ve sayfalara böler', () => {
    const fontPath = join(
      process.cwd(),
      'node_modules',
      'next',
      'dist',
      'compiled',
      '@vercel',
      'og',
      'Geist-Regular.ttf',
    );
    const fontBase64 = readFileSync(fontPath).toString('base64');
    const pdf = generateReportPdf(
      createReport({ insights: ['Açıklama uzunluğu sınırını aşan metin. '.repeat(250)] }),
      fontBase64,
    );
    const content = Buffer.from(pdf).toString('latin1');

    expect(content.match(/\/Type\s*\/Page\b/g)?.length).toBeGreaterThan(1);
  });
});
