import { requireUser } from '@/server/auth';
import { getInsights, refreshInsights } from '@/server/insight-actions';
import { InsightCards } from '@/components/insight-manager';

export default async function InsightsPage() {
  await requireUser();
  let cards = await getInsights();
  if (cards.length === 0) {
    const result = await refreshInsights({ period: 'ay' });
    cards = result.cards;
  }

  return (
    <main id="icerik" className="insights-page">
      <header className="summary-header">
        <div>
          <p className="summary-header__eyebrow">Harcama analizi</p>
          <h1>İçgörüler</h1>
        </div>
      </header>
      <InsightCards initialCards={cards} />
    </main>
  );
}
