import { requireUser } from '@/server/auth';
import { getForecast } from '@/server/tahmin/actions';
import { AlertTriangle, BadgeCheck, CalendarClock, ShieldCheck, TrendingUp } from 'lucide-react';

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('tr-TR', {
    style: 'currency',
    currency: 'TRY',
    minimumFractionDigits: 2,
  }).format(amount / 100);
}

function riskLabel(level: 'Dusuk' | 'Orta' | 'Yuksek') {
  if (level === 'Yuksek') return 'Yüksek';
  if (level === 'Orta') return 'Orta';
  return 'Düşük';
}

export default async function ForecastPage() {
  await requireUser();
  const forecast = await getForecast();

  return (
    <main id="icerik" className="forecast-page">
      <header className="summary-header">
        <div>
          <p className="summary-header__eyebrow">Gelecek aya hazırlık</p>
          <h1>Finansal tahmin ve risk</h1>
        </div>
      </header>

      {!forecast.hasEnoughData ? (
        <section className="card forecast-empty" role="status">
          <TrendingUp size={28} aria-hidden="true" />
          <h2>Daha fazla veri gerekli</h2>
          <p>Finansal tahmin için en az 2 farklı ayda işlem kaydı bulunmalıdır.</p>
        </section>
      ) : (
        <>
          <section className={`card forecast-risk forecast-risk--${forecast.riskLevel.toLowerCase()}`} aria-labelledby="risk-title">
            <div className="forecast-risk__icon" aria-hidden="true">
              {forecast.riskLevel === 'Dusuk' ? <ShieldCheck /> : <AlertTriangle />}
            </div>
            <div>
              <p>Risk seviyesi</p>
              <h2 id="risk-title">{riskLabel(forecast.riskLevel)}</h2>
              <ul>
                {forecast.riskReasons.map((reason) => <li key={reason}>{reason}</li>)}
              </ul>
            </div>
          </section>

          <section className="forecast-grid" aria-label="Tahmin sonuçları">
            <article className="card forecast-card">
              <span><TrendingUp size={18} /> Tahmini gelir</span>
              <strong>{formatCurrency(forecast.income?.likely ?? 0)}</strong>
              <small>En iyi {formatCurrency(forecast.income?.best ?? 0)} · Olası {formatCurrency(forecast.income?.likely ?? 0)} · En kötü {formatCurrency(forecast.income?.worst ?? 0)}</small>
            </article>
            <article className="card forecast-card">
              <span><CalendarClock size={18} /> Tahmini gider</span>
              <strong>{formatCurrency(forecast.expense?.likely ?? 0)}</strong>
              <small>En iyi {formatCurrency(forecast.expense?.best ?? 0)} · Olası {formatCurrency(forecast.expense?.likely ?? 0)} · En kötü {formatCurrency(forecast.expense?.worst ?? 0)}</small>
            </article>
            <article className="card forecast-card">
              <span><BadgeCheck size={18} /> Ay sonu tahmini bakiye</span>
              <strong>{formatCurrency(forecast.endingBalance?.likely ?? 0)}</strong>
              <small>En iyi {formatCurrency(forecast.endingBalance?.best ?? 0)} · Olası {formatCurrency(forecast.endingBalance?.likely ?? 0)} · En kötü {formatCurrency(forecast.endingBalance?.worst ?? 0)}</small>
            </article>
          </section>

          <section className="card forecast-range" aria-labelledby="forecast-range-title">
            <h2 id="forecast-range-title">Tahmin aralığı</h2>
            <div className="forecast-range__bar" role="img" aria-label="En kötü, olası ve en iyi ay sonu bakiye aralığı">
              <span className="forecast-range__best" style={{ width: '34%' }} />
              <span className="forecast-range__likely" style={{ width: '32%' }} />
              <span className="forecast-range__worst" style={{ width: '34%' }} />
            </div>
            <div className="forecast-range__labels">
              <span>En kötü<br /><strong>{formatCurrency(forecast.endingBalance?.worst ?? 0)}</strong></span>
              <span>Olası<br /><strong>{formatCurrency(forecast.endingBalance?.likely ?? 0)}</strong></span>
              <span>En iyi<br /><strong>{formatCurrency(forecast.endingBalance?.best ?? 0)}</strong></span>
            </div>
          </section>

          <div className="forecast-grid forecast-grid--secondary">
            <section className="card" aria-labelledby="debt-risk-title">
              <h2 id="debt-risk-title">Borç yükü</h2>
              <strong className="forecast-metric">%{Math.round(forecast.debtRatio * 100)}</strong>
              <p>{forecast.riskReasons.find((reason) => reason.includes('taksit')) ?? 'Aylık taksitlerin gelire göre yükünü gösterir.'}</p>
            </section>
            <section className="card" aria-labelledby="fund-title">
              <h2 id="fund-title">Acil durum fonu</h2>
              <strong className="forecast-metric">{forecast.emergencyMonths === null ? 'Veri yok' : `${forecast.emergencyMonths.toFixed(1)} ay`}</strong>
              <p>Tasarruf hedeflerinizdeki birikimlerin tahmini aylık gidersel karşılığı.</p>
            </section>
            <section className="card" aria-labelledby="payments-title">
              <h2 id="payments-title">Yaklaşan ödemeler</h2>
              {forecast.upcomingPayments.length === 0 ? (
                <p>Yaklaşan ödeme bulunmuyor.</p>
              ) : (
                <ul className="forecast-payments">
                  {forecast.upcomingPayments.slice(0, 5).map((item) => (
                    <li key={item.id}>
                      <span>{item.title}<small>{new Date(item.dueDate).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long' })}</small></span>
                      <strong>{formatCurrency(item.amount)}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          <p className="forecast-disclaimer">Bu bir tahmindir, kesin sonuç değildir. YZ yalnızca hesaplanan rakamları açıklar; tahmin üretmez.</p>
        </>
      )}
    </main>
  );
}
