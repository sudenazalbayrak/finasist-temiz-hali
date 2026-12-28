import type { Metadata } from 'next';
import { ForgotPasswordForm } from '@/components/password-reset-forms';

export const metadata: Metadata = { title: 'Şifremi unuttum' };

export default function ForgotPasswordPage() {
  return (
    <main id="icerik" className="auth-page">
      <section className="auth-card" aria-labelledby="forgot-password-heading">
        <p className="auth-card__eyebrow">Hesap güvenliği</p>
        <h1 id="forgot-password-heading">Şifrenizi yenileyin</h1>
        <p className="auth-card__description">
          Hesabınızın e-posta adresini yazın. Adres kayıtlıysa size 30 dakika geçerli bir bağlantı göndeririz.
        </p>
        <ForgotPasswordForm />
      </section>
    </main>
  );
}
