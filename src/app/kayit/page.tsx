import type { Metadata } from 'next';
import Link from 'next/link';
import { RegisterForm } from '@/components/register-form';

export const metadata: Metadata = { title: 'Hesap oluştur' };

export default function RegisterPage() {
  return (
    <main id="icerik" className="auth-page">
      <section className="auth-card" aria-labelledby="register-heading">
        <p className="auth-card__eyebrow">FinAsist hesabı</p>
        <h1 id="register-heading">Hesap oluşturun</h1>
        <p className="auth-card__description">
          Bilgilerinizi girin. Şifreniz güvenli biçimde korunur.
        </p>
        <RegisterForm />
        <Link className="auth-card__back" href="/">
          Ana sayfaya dön
        </Link>
      </section>
    </main>
  );
}
