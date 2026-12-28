import type { Metadata } from 'next';
import Link from 'next/link';
import { DeleteAccountForm } from '@/components/delete-account-form';
import { requireUser } from '@/server/auth';

export const metadata: Metadata = { title: 'Hesabımı sil' };

export default async function DeleteAccountPage() {
  await requireUser();

  return (
    <main id="icerik" className="settings-page">
      <p className="welcome__eyebrow">Hesap ve gizlilik</p>
      <h1>Hesabımı sil</h1>
      <section className="card settings-section">
        <h2>Silme işlemi hakkında</h2>
        <p>
          Hesabınız, profil bilgileriniz ve bu hesaba ait gelir, gider, borç, taksit, bütçe,
          hatırlatma ve diğer kayıtlar kalıcı olarak silinir. Bu işlem geri alınamaz.
        </p>
        <p>Devam etmek için şifrenizi doğrulayın ve onay metnini aynen yazın.</p>
        <DeleteAccountForm />
      </section>
      <p><Link href="/hesap">Hesap ayarlarına dön</Link></p>
    </main>
  );
}
