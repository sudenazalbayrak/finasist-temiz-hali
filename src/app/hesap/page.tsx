import type { Metadata } from 'next';
import Link from 'next/link';
import { ProfileForm } from '@/components/profile-form';
import { requireUser } from '@/server/auth';

export const metadata: Metadata = { title: 'Hesap ayarları' };

export default async function AccountPage() {
  const session = await requireUser();

  return (
    <main id="icerik" className="settings-page">
      <p className="welcome__eyebrow">Hesabınız</p>
      <h1>Hesap ayarları</h1>
      <p className="settings-intro">
        Profilinizi ve hesap güvenliği tercihlerinizi buradan yönetin.
      </p>
      <section className="card settings-section" aria-labelledby="profile-title">
        <h2 id="profile-title">Profil</h2>
        <ProfileForm
          name={session.user.name}
          email={session.user.email}
          emailNotifications={session.user.emailNotifications}
        />
      </section>
      <nav className="settings-links" aria-label="Hesap ayarları">
        <Link className="card settings-link" href="/hesap/guvenlik">
          <strong>Şifre ve iki adımlı doğrulama</strong>
          <span>Şifrenizi değiştirin, ek doğrulama ayarlarını yönetin.</span>
        </Link>
        <Link className="card settings-link" href="/hesap/erisilebilirlik">
          <strong>Erişilebilirlik ve görünüm</strong>
          <span>Yazı boyutu, kontrast ve tema tercihlerinizi seçin.</span>
        </Link>
        <a className="card settings-link" href="/api/hesap/veri-indir?format=json">
          <strong>Verilerimi JSON olarak indir</strong>
          <span>Hesabınızın ve finans kayıtlarınızın JSON kopyasını alın.</span>
        </a>
        <a className="card settings-link" href="/api/hesap/veri-indir?format=csv">
          <strong>Verilerimi CSV olarak indir</strong>
          <span>Finans kayıtlarınızı tablo uygulamalarında açabileceğiniz biçimde alın.</span>
        </a>
        <Link className="card settings-link settings-link--danger" href="/hesap/hesap-sil">
          <strong>Hesabımı sil</strong>
          <span>Hesabınızı ve hesabınıza ait verileri silin.</span>
        </Link>
        <Link className="card settings-link" href="/aydinlatma">
          <strong>Aydınlatma metni</strong>
          <span>Kişisel verilerinizin nasıl kullanıldığını okuyun.</span>
        </Link>
        <Link className="card settings-link" href="/gizlilik">
          <strong>Gizlilik ve açık rıza</strong>
          <span>Gizlilik ilkelerini ve isteğe bağlı veri iznini inceleyin.</span>
        </Link>
      </nav>
    </main>
  );
}
