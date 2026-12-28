import type { Metadata } from 'next';
import Link from 'next/link';
import { ThemePreferences } from '@/components/theme-preferences';
import { requireUser } from '@/server/auth';

export const metadata: Metadata = { title: 'Erişilebilirlik ayarları' };

export default async function AccessibilitySettingsPage() {
  const session = await requireUser();
  const preferences = {
    theme: session.user.theme,
    textSize: session.user.textSize,
    highContrast: session.user.highContrast,
  };

  return (
    <main id="icerik" className="settings-page">
      <p className="welcome__eyebrow">Hesabınız</p>
      <h1>Erişilebilirlik ve görünüm</h1>
      <p className="settings-intro">Bu tercihler hesabınızla eşitlenir ve kullandığınız cihazda uygulanır.</p>
      <section className="card settings-section">
        <ThemePreferences id="account-preferences" initialPreferences={preferences} />
      </section>
      <p><Link href="/hesap">Hesap ayarlarına dön</Link></p>
    </main>
  );
}
