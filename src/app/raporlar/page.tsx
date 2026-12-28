import Link from 'next/link';
import { requireUser } from '@/server/auth';
import { getReport } from '@/server/report-actions';
import { ReportCharts } from '@/components/report-charts';

export const dynamic = 'force-dynamic';

const periodLabels = [
  { key: 'gun', label: 'Günlük' },
  { key: 'hafta', label: 'Haftalık' },
  { key: 'ay', label: 'Aylık' },
  { key: 'yil', label: 'Yıllık' },
  { key: 'ozel', label: 'Özel tarih' },
] as const;

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', minimumFractionDigits: 2 }).format(amount / 100);
}

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ donem?: string; kaydir?: string; baslangic?: string; bitis?: string }>;
}) {
  await requireUser();
  const params = await searchParams;
  const period = periodLabels.some((item) => item.key === params.donem)
    ? (params.donem as (typeof periodLabels)[number]['key'])
    : 'ay';
  const parsedOffset = Number(params.kaydir ?? 0);
  const offset = Number.isInteger(parsedOffset) ? Math.max(-120, Math.min(120, parsedOffset)) : 0;
  const report = await getReport(
    period === 'ozel'
      ? { period, start: params.baslangic, end: params.bitis }
      : { period, offset },
  );

  const exportQuery = period === 'ozel'
    ? `format=FORMAT&baslangic=${encodeURIComponent(params.baslangic ?? '')}&bitis=${encodeURIComponent(params.bitis ?? '')}`
    : `format=FORMAT&donem=${period}&kaydir=${offset}`;

  return (
    <main id="icerik" className="reports-page">
      <header className="summary-header">
        <div><p className="summary-header__eyebrow">Finansal görünüm</p><h1>Raporlar</h1></div>
        {report && (
          <div className="report-actions">
            <a className="button" href={`/api/raporlar/disa-aktar?${exportQuery.replace('FORMAT', 'pdf')}`}>PDF indir</a>
            <a className="button button--secondary" href={`/api/raporlar/disa-aktar?${exportQuery.replace('FORMAT', 'csv')}`}>Excel için indir</a>
          </div>
        )}
      </header>

      <nav className="period-tabs" aria-label="Rapor dönemi">
        {periodLabels.map((item) => (
          <Link key={item.key} className={period === item.key ? 'is-active' : ''} href={`/raporlar?donem=${item.key}&kaydir=0`} aria-current={period === item.key ? 'page' : undefined}>
            {item.label}
          </Link>
        ))}
      </nav>

      {period !== 'ozel' ? (
        <div className="period-navigation">
          <Link className="button button--secondary" href={`/raporlar?donem=${period}&kaydir=${offset - 1}`} aria-label="Önceki dönem">← Önceki</Link>
          <strong>{report?.periodLabel ?? 'Dönem'}</strong>
          <Link className="button button--secondary" href={`/raporlar?donem=${period}&kaydir=${offset + 1}`} aria-label="Sonraki dönem">Sonraki →</Link>
        </div>
      ) : (
        <form className="report-date-form" method="get" action="/raporlar">
          <input type="hidden" name="donem" value="ozel" />
          <label>Başlangıç tarihi<input type="date" name="baslangic" defaultValue={params.baslangic} required /></label>
          <label>Bitiş tarihi<input type="date" name="bitis" defaultValue={params.bitis} required /></label>
          <button className="button" type="submit">Raporu göster</button>
        </form>
      )}

      {!report ? (
        <section className="card report-empty"><h2>Rapor bulunamadı</h2><p>Geçerli bir tarih aralığı seçin veya önce işlem ekleyin.</p></section>
      ) : (
        <>
          <section className="summary-cards" aria-label="Rapor özeti">
            <article className="card summary-card summary-card--income"><span>Toplam gelir</span><strong>{formatCurrency(report.income)}</strong></article>
            <article className="card summary-card summary-card--expense"><span>Toplam gider</span><strong>{formatCurrency(report.expense)}</strong></article>
            <article className="card summary-card"><span>Net fark</span><strong>{formatCurrency(report.net)}</strong></article>
            <article className="card summary-card"><span>Kalan borç</span><strong>{formatCurrency(report.debtRemaining)}</strong></article>
          </section>
          <section className="card report-insights" aria-labelledby="report-insights-title">
            <h2 id="report-insights-title">Rapor özeti</h2>
            <p><strong>Dönem:</strong> {report.periodLabel}</p>
            <ul>{report.insights.map((item) => <li key={item}>{item}</li>)}</ul>
          </section>
          <ReportCharts report={report} />
        </>
      )}
    </main>
  );
}
