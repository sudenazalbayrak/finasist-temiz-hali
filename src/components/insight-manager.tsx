'use client';

import { useState, useTransition } from 'react';
import { ThumbsDown, ThumbsUp, Sparkles } from 'lucide-react';
import { refreshInsights, setInsightFeedback, type InsightView } from '@/server/insight-actions';

export function InsightCards({
  initialCards,
  compact = false,
}: {
  initialCards: InsightView[];
  compact?: boolean;
}) {
  const [cards, setCards] = useState(initialCards);
  const [message, setMessage] = useState('');
  const [isPending, startTransition] = useTransition();

  function refresh() {
    startTransition(async () => {
      const result = await refreshInsights({ period: 'ay' });
      setMessage(result.message);
      if (result.cards.length) setCards(result.cards);
    });
  }

  function feedback(id: string, helpful: boolean) {
    startTransition(async () => {
      const result = await setInsightFeedback(id, helpful);
      setMessage(result.message);
      if (result.ok) {
        setCards((current) => current.map((card) => card.id === id ? { ...card, helpful } : card));
      }
    });
  }

  const visibleCards = compact ? cards.slice(0, 2) : cards;
  return (
    <div>
      {!compact && (
        <div className="insight-toolbar">
          <button className="button" type="button" onClick={refresh} disabled={isPending}>
            İçgörüleri yenile
          </button>
          {message && <p role="status">{message}</p>}
        </div>
      )}
      {visibleCards.length === 0 ? (
        <article className="card insight-card">
          <span className="insight-card__label"><Sparkles size={16} /> Yapay zekâ önerisi</span>
          <h2>Henüz yeterli veri yok</h2>
          <p>İçgörü üretmek için harcama kaydı ekleyebilirsiniz.</p>
        </article>
      ) : (
        <div className={compact ? 'insight-grid insight-grid--compact' : 'insight-grid'}>
          {visibleCards.map((card) => (
            <article className="card insight-card" key={card.id}>
              <span className="insight-card__label"><Sparkles size={16} /> Yapay zekâ önerisi</span>
              <h2>{card.title}</h2>
              <p>{card.description}</p>
              {card.metric && <strong className="insight-card__metric">{card.metric}</strong>}
              {card.recommendation && <p className="insight-card__recommendation">{card.recommendation}</p>}
              {!compact && (
                <div className="insight-card__feedback" aria-label="İçgörü geri bildirimi">
                  <span>Faydalı oldu mı?</span>
                  <button type="button" aria-label="Faydalı oldu" aria-pressed={card.helpful === true} onClick={() => feedback(card.id, true)} disabled={isPending}>
                    <ThumbsUp size={18} />
                  </button>
                  <button type="button" aria-label="Faydalı olmadı" aria-pressed={card.helpful === false} onClick={() => feedback(card.id, false)} disabled={isPending}>
                    <ThumbsDown size={18} />
                  </button>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
