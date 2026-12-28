import type { ReactNode } from 'react';
import Link from 'next/link';

export function HomeWelcome({
  name,
  email,
  children,
}: {
  name: string | null;
  email: string;
  children: ReactNode;
}) {
  return (
    <section className="welcome__card" aria-labelledby="welcome-title">
      <p className="welcome__eyebrow">Kişisel finans, daha anlaşılır</p>
      <h1 id="welcome-title">Hoş geldiniz, {name ?? 'FinAsist kullanıcısı'}</h1>
      <p className="welcome__description">
        Gelir, gider, borç ve bütçenizi tek bir yerde takip etmenize yardımcı olacak finans asistanınız
        hazırlanıyor.
      </p>
      <p className="welcome__note">Finansal kararlarınızda kontrol sizde.</p>
      <div className="welcome__account">
        <p>Hesap e-postası: {email}</p>
        <Link className="button button--secondary" href="/hesap">
          Hesap ayarları
        </Link>
        {children}
      </div>
    </section>
  );
}
