import type { ReportResult } from '@/server/report-actions';

export function reportCsvCell(value: string): string {
  const text = value ?? '';
  const formulaLike = /^[\u0000-\u0020\uFEFF]*[=+\-@]/.test(text);
  const safe = formulaLike ? `'${text}` : text;
  return `"${safe.replaceAll('"', '""')}"`;
}

export function reportCsvRow(values: Array<string | number>): string {
  return `${values.map((value) => reportCsvCell(String(value))).join(';')}\r\n`;
}

export function formatTryKurus(amount: number): string {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    minimumFractionDigits: 2,
  }).format(amount / 100);
}

export function* reportCsvRows(report: ReportResult): Iterable<string> {
  yield reportCsvRow(['FinAsist Raporu', 'Dönem', report.periodLabel]);
  yield reportCsvRow(['Toplam gelir', formatTryKurus(report.income)]);
  yield reportCsvRow(['Toplam gider', formatTryKurus(report.expense)]);
  yield reportCsvRow(['Net fark', formatTryKurus(report.net)]);
  yield reportCsvRow(['Kategori', 'Tutar', 'Yüzde']);
  for (const item of report.categories) {
    yield reportCsvRow([item.name, formatTryKurus(item.amount), `%${item.percent}`]);
  }
  yield reportCsvRow(['Gelir-gider eğilimi', 'Gelir', 'Gider']);
  for (const item of report.trend) {
    yield reportCsvRow([item.label, formatTryKurus(item.income), formatTryKurus(item.expense)]);
  }
  yield reportCsvRow(['Bütçe', 'Limit', 'Harcanan', 'Kullanım']);
  for (const item of report.budgets) {
    yield reportCsvRow([
      item.name,
      formatTryKurus(item.limit),
      formatTryKurus(item.spent),
      `%${item.percent}`,
    ]);
  }
  yield reportCsvRow(['Taksit', 'Vade', 'Tutar', 'Durum']);
  for (const item of report.debtSchedule) {
    yield reportCsvRow([
      item.name,
      item.dueDate,
      formatTryKurus(item.amount),
      item.paid ? 'Ödendi' : 'Bekliyor',
    ]);
  }
  yield reportCsvRow(['Dönem içgörüleri']);
  for (const item of report.insights) yield reportCsvRow([item]);
}

export function createReportCsv(report: ReportResult): string {
  return `\uFEFF${Array.from(reportCsvRows(report)).join('')}`;
}
