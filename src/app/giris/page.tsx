import type { Metadata } from 'next';
import { LoginForm } from '@/components/login-form';
import { isSafeNextPath } from '@/server/auth';

export const metadata: Metadata = { title: 'Giriş yap' };

type LoginPageProps = {
  searchParams: Promise<{
    next?: string;
    oturum?: string;
    cikis?: string;
    sifre?: string;
    hesap?: string;
    'cikis-tum-cihazlar'?: string;
  }>;
};

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const nextPath = isSafeNextPath(params.next) ? params.next : undefined;

  return (
    <main id="icerik" className="auth-page">
      <section className="auth-card" aria-labelledby="login-heading">
        <p className="auth-card__eyebrow">FinAsist hesabı</p>
        <h1 id="login-heading">Giriş yapın</h1>
        {params.oturum ? (
          <p className="auth-card__notice">Oturumunuz sona erdi. Devam etmek için yeniden giriş yapın.</p>
        ) : null}
        {params.cikis || params['cikis-tum-cihazlar'] ? (
          <p className="auth-card__notice">Güvenli bir şekilde çıkış yaptınız.</p>
        ) : null}
        {params.sifre === 'degisti' ? (
          <p className="auth-card__notice">Şifreniz güncellendi. Yeni şifrenizle giriş yapın.</p>
        ) : null}
        {params.hesap === 'silindi' ? (
          <p className="auth-card__notice">Hesabınız ve hesabınıza ait veriler silindi.</p>
        ) : null}
        <LoginForm nextPath={nextPath} />
      </section>
    </main>
  );
}
