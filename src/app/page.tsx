import { requireUser } from '@/server/auth';
import { getSummary } from '@/server/summary-actions';
import { donemAraligi, donemEtiketi, type DonemTuru } from '@/lib/donem';
import Link from 'next/link';
import { db } from '@/server/db';
import { getBudgetOverview } from '@/server/budget-actions';
import { getInsights } from '@/server/insight-actions';
import { InsightCards } from '@/components/insight-manager';
import { generateDueRecurringTransactions } from '@/server/recurring-generator';

const periodLabels: Array<{ key: DonemTuru; label: string }> = [
  { key: 'gun', label: 'Günlük' },
  { key: 'hafta', label: 'Haftalık' },
  { key: 'ay', label: 'Aylık' },
  { key: 'yil', label: 'Yıllık' },
];

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    minimumFractionDigits: 2,
  }).format(amount / 100);
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ donem?: string; kaydir?: string }>;
}) {
  const session = await requireUser();
  const params = await searchParams;
  const period: DonemTuru = periodLabels.some((item) => item.key === params.donem)
    ? (params.donem as DonemTuru)
    : 'ay';
  const parsedOffset = Number(params.kaydir ?? 0);
  const offset = Number.isInteger(parsedOffset) ? Math.max(-120, Math.min(120, parsedOffset)) : 0;
  const currentMonth = donemAraligi('ay').start;
  const currentMonthAnchor = new Date(Date.UTC(currentMonth.getUTCFullYear(), currentMonth.getUTCMonth(), 15, 12));
  const selectedPeriodEnd = new Date(donemAraligi(period, offset).end.getTime() - 86_400_000);
  const now = new Date();
  const throughDate = new Date(Math.min(
    Math.max(selectedPeriodEnd.getTime(), currentMonthAnchor.getTime()),
    now.getTime(),
  ));
  await generateDueRecurringTransactions(throughDate, session.user.id, { revalidate: false });
  const summary = await getSummary({ period, offset }, true);
  const [installments, recurring, budgetOverview, insights] = await Promise.all([
    db.installment.findMany({
      where: { userId: session.user.id, paidAt: null, dueDate: { gte: new Date() } },
      include: { debt: { select: { name: true } } },
      orderBy: { dueDate: 'asc' },
      take: 5,
    }),
    db.recurringRule.findMany({
      where: { userId: session.user.id, active: true, type: 'GIDER', nextDate: { gte: new Date() } },
      orderBy: { nextDate: 'asc' },
      take: 5,
    }),
    getBudgetOverview(),
    getInsights(2),
  ]);
  const upcoming = [
    ...installments.map((item) => ({ id: item.id, title: item.debt.name, amount: Number(item.amount), dueDate: item.dueDate })),
    ...recurring.map((item) => ({ id: item.id, title: item.name, amount: Number(item.amount), dueDate: item.nextDate })),
  ].sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime()).slice(0, 5);

  return (
    <main id="icerik" className="summary-page">
      <div className="summary-page__content">
        <header className="summary-header">
          <div>
            <p className="summary-header__eyebrow">Merhaba, {session.user.name ?? 'FinAsist kullanıcısı'}</p>
            <h1>Özet</h1>
          </div>
          <Link className="button" href="/islemler">
            + Ekle
          </Link>
        </header>

        <nav className="period-tabs" aria-label="Özet dönemi">
          {periodLabels.map((item) => (
            <Link
              key={item.key}
              className={period === item.key ? 'is-active' : ''}
              href={`/?donem=${item.key}&kaydir=0`}
              aria-current={period === item.key ? 'page' : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="period-navigation">
          <Link className="button button--secondary" href={`/?donem=${period}&kaydir=${offset - 1}`} aria-label="Önceki dönem">
            ← Önceki
          </Link>
          <strong>{donemEtiketi(period, offset)}</strong>
          <Link className="button button--secondary" href={`/?donem=${period}&kaydir=${offset + 1}`} aria-label="Sonraki dönem">
            Sonraki →
          </Link>
        </div>

        {summary ? (
          <>
            <section className="summary-cards" aria-label="Dönem özeti">
              <article className="card summary-card summary-card--income"><span>Toplam gelir</span><strong>{formatCurrency(summary.income)}</strong></article>
              <article className="card summary-card summary-card--expense"><span>Toplam gider</span><strong>{formatCurrency(summary.expense)}</strong></article>
              <article className="card summary-card"><span>Kalan</span><strong>{formatCurrency(summary.difference)}</strong></article>
              <article className="card summary-card"><span>Tasarruf oranı</span><strong>%{summary.savingsRate}</strong></article>
            </section>

            <section className="comparison-card card" aria-label="Önceki dönem karşılaştırması">
              {summary.previousExpense === 0 && summary.expense === 0
                ? 'Geçen dönemde ve bu dönemde gider yok.'
                : summary.previousExpense === 0
                  ? 'Yeni: Bu dönemin gideri önceki dönemde hiç harcanmadı.'
                  : `Geçen döneme göre %${Math.abs(Math.round(((summary.expense - summary.previousExpense) / summary.previousExpense) * 100))} ${summary.expense >= summary.previousExpense ? 'daha fazla harcama' : 'daha az harcama'}.`}
            </section>

            <section className="card home-insights" aria-labelledby="home-insights-title">
              <div className="home-insights__header">
                <h2 id="home-insights-title">Önemli içgörüler</h2>
                <Link className="button button--secondary" href="/icgoruler">Tümünü gör</Link>
              </div>
              <InsightCards initialCards={insights} compact />
            </section>

            <div className="summary-grid">
              <section className="card category-summary" aria-labelledby="category-summary-title">
                <h2 id="category-summary-title">Kategori harcamaları</h2>
                {summary.categories.length === 0 ? (
                  <p className="summary-empty">Bu dönemde gider kaydı yok.</p>
                ) : (
                  <div className="table-wrap">
                    <table>
                      <caption className="sr-only">Kategori bazlı harcamalar</caption>
                      <thead><tr><th>Kategori</th><th>Tutar</th><th>Yüzde</th><th>İşlem</th></tr></thead>
                      <tbody>
                        {summary.categories.map((category) => (
                          <tr key={category.id ?? 'uncategorized'}>
                            <td data-label="Kategori">
                              <Link
                                className="category-summary__link"
                                href={`/islemler?donem=${period === 'gun' ? 'today' : period === 'hafta' ? 'week' : period === 'ay' ? 'month' : 'year'}&tur=GIDER${category.id ? `&kategori=${category.id}` : ''}`}
                              >
                                <span className="category-summary__dot" style={{ backgroundColor: category.color }} aria-hidden="true" />
                                {category.name}
                              </Link>
                              <div className="category-summary__bar" aria-hidden="true"><span style={{ width: `${category.percent}%`, backgroundColor: category.color }} /></div>
                            </td>
                            <td data-label="Tutar">{formatCurrency(category.amount)}</td>
                            <td data-label="Yüzde">%{category.percent}</td>
                            <td data-label="İşlem">{category.count}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <section className="card upcoming-card" aria-labelledby="upcoming-title">
                <h2 id="upcoming-title">Yaklaşan ödemeler</h2>
                {upcoming.length === 0 ? (
                  <p>Yaklaşan ödeme bulunmuyor.</p>
                ) : (
                  <ul className="upcoming-list">
                    {upcoming.map((item) => (
                      <li key={item.id}><span><strong>{item.title}</strong><small>{item.dueDate.toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}</small></span><strong>{formatCurrency(item.amount)}</strong></li>
                    ))}
                  </ul>
                )}
                <Link className="button button--secondary" href="/odemeler">Ödeme takvimini aç</Link>
              </section>

              <section className="card budget-home-card" aria-labelledby="budget-home-title">
                <h2 id="budget-home-title">Bütçe ve hedefler</h2>
                {budgetOverview.budgets.length === 0 && budgetOverview.goals.length === 0 ? (
                  <p>Henüz bütçe veya tasarruf hedefi yok.</p>
                ) : (
                  <ul className="budget-home-list">
                    {budgetOverview.budgets.slice(0, 3).map((budget) => (
                      <li key={budget.id}>
                        <span><strong>{budget.categoryName ?? budget.name}</strong><small>{budget.percent}% kullanıldı</small></span>
                        <strong>{formatCurrency(budget.remaining)} kaldı</strong>
                      </li>
                    ))}
                    {budgetOverview.goals.slice(0, 2).map((goal) => (
                      <li key={goal.id}>
                        <span><strong>{goal.name}</strong><small>%{goal.progress} tamamlandı</small></span>
                        <strong>{formatCurrency(goal.savedAmount)}</strong>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="budget-home-projection">Ay sonu projeksiyonu: yaklaşık {formatCurrency(budgetOverview.projection)}</p>
                <Link className="button button--secondary" href="/butce">Bütçe ve hedefleri aç</Link>
              </section>

              <section className="card recent-card" aria-labelledby="recent-title">
                <h2 id="recent-title">Son işlemler</h2>
                {summary.recentTransactions.length === 0 ? (
                  <p className="summary-empty">Henüz işlem kaydı yok.</p>
                ) : (
                  <ul className="recent-list">
                    {summary.recentTransactions.map((transaction) => (
                      <li key={transaction.id}>
                        <span>
                          <strong>{transaction.description || transaction.category?.name || 'İşlem'}</strong>
                          <small>{new Date(`${transaction.date}T12:00:00Z`).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}</small>
                        </span>
                        <strong className={transaction.type === 'GELIR' ? 'amount-income' : 'amount-expense'}>
                          {transaction.type === 'GELIR' ? '+' : '-'}{formatCurrency(transaction.amount)}
                        </strong>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>
          </>
        ) : (
          <p className="summary-empty">Özet bilgisi alınamadı.</p>
        )}
      </div>
    </main>
  );
}
