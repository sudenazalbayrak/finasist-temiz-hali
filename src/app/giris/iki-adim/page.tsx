import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { TwoFactorLoginForm } from '@/components/two-factor-login-form';
import { getPendingLogin } from '@/server/auth';

export const metadata: Metadata = { title: 'İki adımlı doğrulama' };

export default async function TwoFactorLoginPage() {
  const pending = await getPendingLogin();
  if (!pending) redirect('/giris?oturum=sona-erdi');

  return (
    <main id="icerik" className="auth-page">
      <section className="auth-card" aria-labelledby="two-factor-heading">
        <p className="auth-card__eyebrow">FinAsist hesabı</p>
        <h1 id="two-factor-heading">Girişinizi doğrulayın</h1>
        <p className="auth-card__description">
          {pending.email} hesabı için kimlik doğrulama uygulamanızdaki kodu girin.
        </p>
        <TwoFactorLoginForm />
      </section>
    </main>
  );
}
