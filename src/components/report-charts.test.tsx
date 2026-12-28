import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import type { ReportResult } from '@/server/report-actions';

vi.mock('next/dynamic', () => ({
  default: () => () => null,
}));

import { ReportCharts } from '@/components/report-charts';

const report: ReportResult = {
  periodLabel: 'Aralık 2026',
  start: '2026-12-01',
  end: '2026-12-31',
  income: 200000,
  expense: 123456,
  net: 76544,
  categories: [{ name: 'Eğitim', amount: 123456, count: 2, percent: 100, color: '#1D4ED8' }],
  trend: [{ label: 'Ara 2026', income: 200000, expense: 123456 }],
  netSavings: [{ label: 'Ara 2026', income: 76544, expense: 0 }],
  debtRemaining: 50000,
  debtMonthly: 10000,
  debtOverdue: 0,
  debtSchedule: [{ name: 'Taksit', dueDate: '2026-12-15', amount: 10000, paid: false }],
  budgets: [{ name: 'Eğitim', limit: 150000, spent: 123456, percent: 82 }],
  insights: ['Bu dönem özeti.'],
};

describe('Rapor grafiklerinin tablo alternatifleri', () => {
  it('her rapor grafiği ve taksit özeti için görünür tablo sağlar', () => {
    render(<ReportCharts report={report} />);

    expect(
      screen.getByRole('table', { name: 'Kategori dağılımı tablo alternatifi' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('table', { name: 'Gelir-gider eğilimi tablo alternatifi' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('table', { name: 'Net birikim değişimi tablo alternatifi' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('table', { name: 'Borç taksit takvimi' })).toBeInTheDocument();
    expect(
      screen.getByRole('table', { name: 'Bütçe uyumu tablo alternatifi' }),
    ).toBeInTheDocument();
  });
});
