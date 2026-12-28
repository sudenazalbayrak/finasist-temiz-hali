import type { Metadata } from 'next';
import Link from 'next/link';
import { ChangePasswordForm, TwoFactorSettings } from '@/components/account-security-settings';
import { requireUser } from '@/server/auth';
import { db } from '@/server/db';

export const metadata: Metadata = { title: 'Güvenlik ayarları' };

export default async function SecuritySettingsPage() {
  const session = await requireUser();
  const [totp, remainingBackupCodes] = await Promise.all([
    db.totpSecret.findUnique({
      where: { userId: session.user.id },
      select: { enabled: true, verifiedAt: true },
    }),
    db.totpBackupCode.count({ where: { userId: session.user.id, usedAt: null } }),
  ]);
  const enabled = Boolean(totp?.enabled && totp.verifiedAt);

  return (
    <main id="icerik" className="settings-page">
      <p className="welcome__eyebrow">Hesabınız</p>
      <h1>Güvenlik ayarları</h1>
      <section className="card settings-section" aria-labelledby="password-title">
        <h2 id="password-title">Şifreyi değiştir</h2>
        <p>Şifreniz değişince açık oturumlarınız kapatılır.</p>
        <ChangePasswordForm />
      </section>
      <section className="card settings-section">
        <TwoFactorSettings enabled={enabled} remainingBackupCodes={remainingBackupCodes} />
      </section>
      <p><Link href="/hesap">Hesap ayarlarına dön</Link></p>
    </main>
  );
}
