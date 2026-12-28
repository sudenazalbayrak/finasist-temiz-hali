import type { Metadata } from 'next';
import Link from 'next/link';
import { ResetPasswordForm } from '@/components/password-reset-forms';

export const metadata: Metadata = { title: 'Yeni şifre belirle' };

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const validToken = token && /^[A-Za-z0-9_-]{43}$/.test(token) ? token : null;

  return (
    <main id="icerik" className="auth-page">
      <section className="auth-card" aria-labelledby="reset-password-heading">
        <p className="auth-card__eyebrow">Hesap güvenliği</p>
        <h1 id="reset-password-heading">Yeni şifre belirleyin</h1>
        {validToken ? (
          <ResetPasswordForm token={validToken} />
        ) : (
          <>
            <p className="auth-card__description">Bağlantı eksik veya geçersiz. Yeni bir bağlantı isteyin.</p>
            <Link className="button button--primary" href="/sifremi-unuttum">Yeni bağlantı iste</Link>
          </>
        )}
      </section>
    </main>
  );
}
