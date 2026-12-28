export default function Loading() {
  return (
    <main id="icerik" className="summary-page" aria-busy="true" aria-label="Özet yükleniyor">
      <div className="summary-page__content skeleton">
        <div className="skeleton__line" />
        <div className="skeleton__line skeleton__line--short" />
        <div className="skeleton__line" />
        <div className="skeleton__line" />
      </div>
    </main>
  );
}
