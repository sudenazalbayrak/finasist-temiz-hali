'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Bot,
  ChartNoAxesCombined,
  CircleGauge,
  HandCoins,
  PiggyBank,
  ReceiptText,
  CalendarClock,
  Bell,
  Lightbulb,
  TrendingUp,
  CircleHelp,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { ThemePreferences } from '@/components/theme-preferences';
import { AccessibilityTour } from '@/components/accessibility-tour';
import { logoutAction, logoutAllAction } from '@/server/auth-actions';

const navigation = [
  { label: 'Özet', href: '/', icon: CircleGauge },
  { label: 'İşlemler', href: '/islemler', icon: ReceiptText },
  { label: 'Borçlar', href: '/borclar', icon: HandCoins },
  { label: 'Ödemeler', href: '/odemeler', icon: CalendarClock },
  { label: 'Bildirimler', href: '/bildirimler', icon: Bell },
  { label: 'Bütçe', href: '/butce', icon: PiggyBank },
  { label: 'Raporlar', href: '/raporlar', icon: ChartNoAxesCombined },
  { label: 'İçgörüler', href: '/icgoruler', icon: Lightbulb },
  { label: 'Tahmin', href: '/tahmin', icon: TrendingUp },
  { label: 'Asistan', href: '/asistan', icon: Bot },
] as const;

export function AppShell({
  children,
  preferences,
  isAdmin = false,
}: {
  children: ReactNode;
  preferences?: { theme: string; textSize: string; highContrast: boolean };
  isAdmin?: boolean;
}) {
  const pathname = usePathname();
  const [moreOpen, setMoreOpen] = useState(false);
  const isPublicSimplePage =
    ['/giris', '/kayit', '/gizlilik', '/aydinlatma', '/sifremi-unuttum', '/sifre-sifirla', '/yardim'].includes(pathname) ||
    pathname.startsWith('/giris/');

  if (isPublicSimplePage) {
    return <div className="app-shell app-shell--simple">{children}</div>;
  }

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="Ana gezinme">
        <Link className="brand" href="/">
          <span className="brand__mark" aria-hidden="true" style={{ background: 'transparent' }}>
            <svg width="40" height="40" viewBox="0 0 40 40" fill="none" xmlns="http://www.w3.org/2000/svg">
              <defs>
                <linearGradient id="finasistGrad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
                  <stop offset="0%" stopColor="#2563EB" />
                  <stop offset="100%" stopColor="#0D9488" />
                </linearGradient>
              </defs>
              <path d="M20 2L35.5885 11V29L20 38L4.41154 29V11L20 2Z" fill="url(#finasistGrad)" />
              <path d="M13 26V14H22M13 20H19M19 25L27 15M27 15H22M27 15V20" stroke="white" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          <span style={{ letterSpacing: '-0.02em' }}>
            <strong style={{ fontWeight: 700 }}>Fin</strong>
            <span style={{ fontWeight: 400 }}>Asist</span>
          </span>
        </Link>
        <nav className="sidebar__nav">
          {navigation.map(({ label, href, icon: Icon }) => (
            <Link key={href} href={href}>
              <Icon size={20} aria-hidden="true" />
              <span>{label}</span>
            </Link>
          ))}
          {isAdmin ? (
            <Link href="/admin">
              <ShieldCheck size={20} aria-hidden="true" />
              <span>Yönetici Paneli</span>
            </Link>
          ) : null}
          <Link href="/yardim">
            <CircleHelp size={20} aria-hidden="true" />
            <span>Yardım</span>
          </Link>
        </nav>

        <div className="sidebar__logout">
          <form action={logoutAction}>
            <button type="submit" className="sidebar__logout-btn">
              <LogOut size={18} aria-hidden="true" />
              <span>Bu cihazdan çıkış</span>
            </button>
          </form>
          <form
            action={logoutAllAction}
            onSubmit={(event) => {
              if (!window.confirm('Tüm cihazlardaki oturumlarınız kapatılsın mı?')) {
                event.preventDefault();
              }
            }}
          >
            <button type="submit" className="sidebar__logout-btn sidebar__logout-btn--danger">
              <LogOut size={18} aria-hidden="true" />
              <span>Tüm cihazlardan çıkış</span>
            </button>
          </form>
        </div>

        <ThemePreferences id="sidebar-preferences" initialPreferences={preferences} />
      </aside>

      <div className="app-shell__content">
        {children}
        {preferences ? <AccessibilityTour initialPreferences={preferences} /> : null}
      </div>

      <nav className="assistant-float-nav" aria-label="Hızlı işlemler">
        <Link className="assistant-float-button" href="/asistan" aria-label="Asistana sor">
          <Bot size={20} aria-hidden="true" />
          <span>Asistana sor</span>
        </Link>
      </nav>

      <nav className="bottom-nav" aria-label="Ana gezinme">
        {navigation.slice(0, 4).map(({ label, href, icon: Icon }) => (
          <Link key={href} href={href}>
            <Icon size={22} aria-hidden="true" />
            <span>{label}</span>
          </Link>
        ))}
        <button
          type="button"
          className={moreOpen ? 'is-active' : ''}
          aria-expanded={moreOpen}
          aria-controls="more-navigation"
          onClick={() => setMoreOpen((current) => !current)}
        >
          <CircleHelp size={22} aria-hidden="true" />
          <span>Daha fazla</span>
        </button>
      </nav>
      {moreOpen ? (
        <nav id="more-navigation" className="more-navigation" aria-label="Diğer sayfalar">
          {navigation.slice(4).map(({ label, href, icon: Icon }) => (
            <Link key={href} href={href} onClick={() => setMoreOpen(false)}>
              <Icon size={20} aria-hidden="true" />
              <span>{label}</span>
            </Link>
          ))}
          {isAdmin ? (
            <Link href="/admin" onClick={() => setMoreOpen(false)}>
              <ShieldCheck size={20} aria-hidden="true" />
              <span>Yönetici Paneli</span>
            </Link>
          ) : null}
          <Link href="/yardim" onClick={() => setMoreOpen(false)}>
            <CircleHelp size={20} aria-hidden="true" />
            <span>Yardım</span>
          </Link>
        </nav>
      ) : null}
    </div>
  );
}