import Link from 'next/link';

export default function NotFound() {
  return (
    <main id="icerik" className="message-page" tabIndex={-1}>
      <div className="message-page__content">
        <p className="message-page__code">404</p>
        <h1>Bu sayfayı bulamadık</h1>
        <p>Adres değişmiş veya sayfa kaldırılmış olabilir.</p>
        <Link className="message-page__link" href="/">
          Ana sayfaya dön
        </Link>
      </div>
    </main>
  );
}
