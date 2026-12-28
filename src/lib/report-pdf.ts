import { jsPDF } from 'jspdf';
import type { ReportResult } from '@/server/report-actions';
import { formatTryKurus } from '@/lib/report-export';

export function generateReportPdf(report: ReportResult, fontBase64: string): ArrayBuffer {
  const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  pdf.addFileToVFS('Geist-Regular.ttf', fontBase64);
  pdf.addFont('Geist-Regular.ttf', 'Geist', 'normal');
  pdf.setFont('Geist', 'normal');

  let y = 20;
  const writeWrapped = (text: string, fontSize: number, gap = 2) => {
    pdf.setFontSize(fontSize);
    const lines = pdf.splitTextToSize(text, 180) as string[];
    for (const line of lines) {
      if (y > 280) {
        pdf.addPage();
        y = 20;
      }
      pdf.text(line, 14, y);
      y += Math.max(6, fontSize * 0.4);
    }
    y += gap;
  };
  const writeSection = (title: string) => {
    y += 3;
    writeWrapped(title, 14, 2);
  };

  writeWrapped('FinAsist Raporu', 20, 2);
  writeWrapped(`Dönem: ${report.periodLabel}`, 12);
  writeWrapped(`Toplam gelir: ${formatTryKurus(report.income)}`, 12);
  writeWrapped(`Toplam gider: ${formatTryKurus(report.expense)}`, 12);
  writeWrapped(`Net fark: ${formatTryKurus(report.net)}`, 12);
  writeWrapped(`Kalan borç: ${formatTryKurus(report.debtRemaining)}`, 12);

  writeSection('Kategori dağılımı');
  if (report.categories.length === 0) writeWrapped('Bu dönemde gider kaydı bulunmuyor.', 11);
  for (const item of report.categories) {
    writeWrapped(`${item.name}: ${formatTryKurus(item.amount)} (%${item.percent})`, 11);
  }

  writeSection('Bütçe uyumu');
  if (report.budgets.length === 0) writeWrapped('Bu dönemde bütçe kaydı bulunmuyor.', 11);
  for (const item of report.budgets) {
    writeWrapped(
      `${item.name}: ${formatTryKurus(item.spent)} / ${formatTryKurus(item.limit)} (%${item.percent})`,
      11,
    );
  }

  writeSection('Taksit takvimi');
  if (report.debtSchedule.length === 0) writeWrapped('Bu dönemde taksit kaydı bulunmuyor.', 11);
  for (const item of report.debtSchedule) {
    writeWrapped(
      `${item.name} — ${item.dueDate} — ${formatTryKurus(item.amount)} — ${item.paid ? 'Ödendi' : 'Bekliyor'}`,
      11,
    );
  }

  writeSection('İçgörüler');
  for (const item of report.insights) writeWrapped(item, 11);

  return pdf.output('arraybuffer');
}
