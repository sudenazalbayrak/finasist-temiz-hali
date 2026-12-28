'use client';

export default function ErrorPage({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main id="icerik" className="message-page" tabIndex={-1}>
      <div className="message-page__content">
        <p className="message-page__code">Bir sorun oluştu</p>
        <h1>Sayfa şu anda açılamıyor</h1>
        <p>Lütfen yeniden deneyin. Sorun devam ederse daha sonra tekrar kontrol edin.</p>
        <button className="message-page__link" onClick={() => reset()} type="button">
          Yeniden dene
        </button>
      </div>
    </main>
  );
}
