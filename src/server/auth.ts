import { cache } from 'react';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { hashSessionToken } from '@/lib/session-security';
import { db } from '@/server/db';

export { createSessionToken, hashSessionToken, isSafeNextPath } from '@/lib/session-security';

const isSecureCookie =
  process.env.APP_URL?.startsWith('https://') ||
  (process.env.NODE_ENV === 'production' && !process.env.APP_URL?.startsWith('http://'));

export const SESSION_COOKIE_NAME = isSecureCookie
  ? '__Host-finasist-session'
  : 'finasist-session';
export const PENDING_LOGIN_COOKIE_NAME = isSecureCookie
  ? '__Host-finasist-pending'
  : 'finasist-pending';
export const SESSION_IDLE_MS = 30 * 60 * 1000;
export const SESSION_ABSOLUTE_MS = 7 * 24 * 60 * 60 * 1000;

export type AuthenticatedSession = {
  id: string;
  expiresAt: Date;
  absoluteExpiresAt: Date;
  user: {
    id: string;
    email: string;
    name: string | null;
    currency: string;
    emailNotifications: boolean;
    theme: string;
    textSize: string;
    highContrast: boolean;
  };
};

export const getCurrentSession = cache(async (): Promise<AuthenticatedSession | null> => {
  const token = (await cookies()).get(SESSION_COOKIE_NAME)?.value;
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;

  const now = new Date();
  const session = await db.session.findFirst({
    where: {
      tokenHash: hashSessionToken(token),
      expiresAt: { gt: now },
      absoluteExpiresAt: { gt: now },
    },
    select: {
      id: true,
      expiresAt: true,
      absoluteExpiresAt: true,
      user: {
        select: {
          id: true,
          email: true,
          name: true,
          currency: true,
          emailNotifications: true,
          theme: true,
          textSize: true,
          highContrast: true,
        },
      },
    },
  });

  if (!session) return null;

  const expiresAt = new Date(Math.min(now.getTime() + SESSION_IDLE_MS, session.absoluteExpiresAt.getTime()));
  const refreshed = await db.session.updateMany({
    where: {
      id: session.id,
      expiresAt: { gt: now },
      absoluteExpiresAt: { gt: now },
    },
    data: { expiresAt },
  });
  if (refreshed.count !== 1) return null;

  return { ...session, expiresAt };
});

export async function getPendingLogin(): Promise<{ id: string; userId: string; email: string } | null> {
  const token = (await cookies()).get(PENDING_LOGIN_COOKIE_NAME)?.value;
  if (!token || !/^[A-Za-z0-9_-]{43}$/.test(token)) return null;
  const pending = await db.pendingLogin.findFirst({
    where: { tokenHash: hashSessionToken(token), expiresAt: { gt: new Date() } },
    select: { id: true, userId: true, user: { select: { email: true } } },
  });
  if (!pending) return null;
  return { id: pending.id, userId: pending.userId, email: pending.user.email };
}

export function getPendingLoginCookieOptions() {
  return {
    httpOnly: true,
    secure: isSecureCookie,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: 5 * 60,
  };
}

export async function requireUser(): Promise<AuthenticatedSession> {
  const session = await getCurrentSession();
  if (!session) redirect('/giris?oturum=sona-erdi');
  return session;
}

export function getSessionCookieOptions() {
  return {
    httpOnly: true,
    secure: isSecureCookie,
    sameSite: 'lax' as const,
    path: '/',
    maxAge: Math.floor(SESSION_ABSOLUTE_MS / 1000),
  };
}