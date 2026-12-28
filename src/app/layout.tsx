import type { Metadata } from 'next';
import { headers } from 'next/headers';
import Script from 'next/script';
import { Atkinson_Hyperlegible } from 'next/font/google';
import { AppShell } from '@/components/app-shell';
import { getCurrentSession } from '@/server/auth';
import { db } from '@/server/db';
import '../styles/globals.css';

const atkinson = Atkinson_Hyperlegible({
  weight: ['400', '700'],
  subsets: ['latin', 'latin-ext'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'FinAsist | Kişisel Finans Asistanı',
    template: '%s | FinAsist',
  },
  description:
    'Gelir, gider, borç ve bütçenizi anlaşılır biçimde takip etmenize yardımcı olan kişisel finans asistanı.',
  icons: {
    icon: '/favicon.svg',
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const nonce = (await headers()).get('x-nonce') ?? undefined;
  const session = await getCurrentSession();
  const preferences = session
    ? {
        theme: session.user.theme,
        textSize: session.user.textSize,
        highContrast: session.user.highContrast,
      }
    : undefined;

  let isAdmin = false;
  if (session?.user?.id) {
    const currentUser = await db.user.findUnique({
      where: { id: session.user.id },
      select: { role: true },
    });
    isAdmin = currentUser?.role === 'ADMIN';
  }

  return (
    <html
      lang="tr"
      suppressHydrationWarning
      data-theme={preferences?.theme}
      data-text-size={preferences?.textSize}
      data-contrast={preferences?.highContrast ? 'high' : undefined}
    >
      <head>
        <Script src="/theme-init.js" strategy="beforeInteractive" nonce={nonce} />
      </head>
      <body className={atkinson.className}>
        <header className="skip-navigation">
          <a className="skip-link" href="#icerik">
            İçeriğe atla
          </a>
        </header>
        <AppShell preferences={preferences} isAdmin={isAdmin}>
          {children}
        </AppShell>
      </body>
    </html>
  );
}