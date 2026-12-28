'use server';

import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { getFormString, loginSchema, registrationSchema } from '@/lib/auth-validation';
import {
  createSessionToken,
  getCurrentSession,
  getSessionCookieOptions,
  getPendingLoginCookieOptions,
  hashSessionToken,
  isSafeNextPath,
  SESSION_ABSOLUTE_MS,
  SESSION_COOKIE_NAME,
  SESSION_IDLE_MS,
  PENDING_LOGIN_COOKIE_NAME,
} from '@/server/auth';
import { db } from '@/server/db';
import { hashPassword, verifyPassword } from '@/server/password-hashing';
import { reserveRateLimitAttempt } from '@/server/rate-limit';

// This is a decoy hash. Comparing it for unknown accounts keeps the login path similar.
const dummyHash =
  '$argon2id$v=19$m=65536,t=3,p=1$u/yVf5qnHn6z+8UXHDQmiA$tsn0i2wYjePf/VgiTt4O/wscj2dl4i8G9zhc2weXcaE';

const loginWindowMs = 15 * 60 * 1000;
const registrationWindowMs = 60 * 60 * 1000;
const consentVersion = 'finansal-veri-isleme-2026-12-18';
const noticeVersion = 'aydinlatma-2026-12-18';

export type AuthActionState = {
  message?: string;
  fieldErrors?: Partial<Record<'name' | 'email' | 'password' | 'privacyNoticeRead', string>>;
  values?: { name?: string; email?: string };
};

async function hasValidOrigin(): Promise<boolean> {
  const requestHeaders = await headers();
  const origin = requestHeaders.get('origin');
  const requestHost =
    requestHeaders.get('x-forwarded-host')?.split(',')[0]?.trim() ?? requestHeaders.get('host');
  const forwardedProtocol = requestHeaders.get('x-forwarded-proto')?.split(',')[0]?.trim();

  if (!origin || !requestHost) return false;

  try {
    const originUrl = new URL(origin);
    const protocolMatches = !forwardedProtocol || originUrl.protocol === `${forwardedProtocol.toLowerCase()}:`;
    return (
      protocolMatches &&
      originUrl.host.toLocaleLowerCase('en-US') === requestHost.toLocaleLowerCase('en-US')
    );
  } catch {
    return false;
  }
}

async function getClientIp(): Promise<string> {
  const requestHeaders = await headers();
  const forwarded = requestHeaders.get('x-forwarded-for')?.split(',')[0]?.trim();
  const realIp = requestHeaders.get('x-real-ip')?.trim();
  const candidate = forwarded || realIp || 'unknown';
  return candidate.slice(0, 64);
}

function getFieldErrors(
  issues: Array<{ path: PropertyKey[]; message: string }>,
): AuthActionState['fieldErrors'] {
  const errors: NonNullable<AuthActionState['fieldErrors']> = {};

  for (const issue of issues) {
    const key = issue.path[0];
    if (
      (key === 'name' || key === 'email' || key === 'password' || key === 'privacyNoticeRead') &&
      !errors[key]
    ) {
      errors[key] = issue.message;
    }
  }

  return errors;
}

async function recordLoginFailure(
  userId: string | null,
  reason: 'credentials' | 'rate_limit',
  ipAddress: string,
) {
  await db.auditLog.create({
    data: {
      userId,
      action: 'login_failed',
      entity: 'auth',
      metadata: { reason },
      ipAddress,
    },
  });
}

export async function registerAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  if (!(await hasValidOrigin())) {
    return { message: 'İsteğiniz doğrulanamadı. Sayfayı yenileyip yeniden deneyin.' };
  }

  const clientIp = await getClientIp();
  const canRegister = await reserveRateLimitAttempt({
    scope: 'register-ip',
    identity: clientIp,
    limit: 10,
    windowMs: registrationWindowMs,
  });

  if (!canRegister) {
    return { message: 'Çok fazla kayıt denemesi yapıldı. Bir süre sonra yeniden deneyin.' };
  }

  const input = {
    name: getFormString(formData, 'name'),
    email: getFormString(formData, 'email'),
    password: getFormString(formData, 'password'),
    privacyNoticeRead: getFormString(formData, 'privacyNoticeRead'),
    financialDataConsent: getFormString(formData, 'financialDataConsent') === 'on',
  };
  const parsed = registrationSchema.safeParse(input);

  if (!parsed.success) {
    return {
      message: 'Bilgilerinizi kontrol edin.',
      fieldErrors: getFieldErrors(parsed.error.issues),
      values: { name: input.name.slice(0, 80), email: input.email.slice(0, 254) },
    };
  }

  let passwordHash: string;
  try {
    passwordHash = await hashPassword(parsed.data.password);
  } catch {
    return {
      message: 'Kayıt şu anda tamamlanamadı. Biraz sonra yeniden deneyin.',
      values: { name: input.name.slice(0, 80), email: parsed.data.email },
    };
  }
  const token = createSessionToken();
  const now = new Date();
  const absoluteExpiresAt = new Date(now.getTime() + SESSION_ABSOLUTE_MS);

  try {
    await db.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: {
          name: parsed.data.name,
          email: parsed.data.email,
          passwordHash,
        },
        select: { id: true },
      });

      await tx.session.create({
        data: {
          userId: createdUser.id,
          tokenHash: hashSessionToken(token),
          expiresAt: new Date(Math.min(now.getTime() + SESSION_IDLE_MS, absoluteExpiresAt.getTime())),
          absoluteExpiresAt,
        },
      });

      await tx.auditLog.create({
        data: {
          userId: createdUser.id,
          action: 'register',
          entity: 'auth',
          metadata: { noticeVersion, noticeRead: true },
          ipAddress: clientIp,
        },
      });

      if (parsed.data.financialDataConsent) {
        await tx.auditLog.create({
          data: {
            userId: createdUser.id,
            action: 'financial_data_consent_granted',
            entity: 'privacy_consent',
            metadata: { consentVersion, grantedAt: now.toISOString() },
          },
        });
      }

      return createdUser;
    });

    (await cookies()).set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
  } catch {
    return {
      message: 'Kayıt tamamlanamadı. E-posta adresinizi kontrol edin veya giriş yapmayı deneyin.',
      values: { name: input.name.slice(0, 80), email: parsed.data.email },
    };
  }

  redirect('/');
}

export async function loginAction(
  _previousState: AuthActionState,
  formData: FormData,
): Promise<AuthActionState> {
  if (!(await hasValidOrigin())) {
    return { message: 'İsteğiniz doğrulanamadı. Sayfayı yenileyip yeniden deneyin.' };
  }

  const rawEmail = getFormString(formData, 'email').trim().toLocaleLowerCase('en-US').slice(0, 254);
  const clientIp = await getClientIp();
  const canTryEmailAndIp = await reserveRateLimitAttempt({
    scope: 'login-email-ip',
    identity: `${rawEmail}\0${clientIp}`,
    limit: 5,
    windowMs: loginWindowMs,
  });
  const canTryIp = await reserveRateLimitAttempt({
    scope: 'login-ip',
    identity: clientIp,
    limit: 15,
    windowMs: loginWindowMs,
  });

  if (!canTryEmailAndIp || !canTryIp) {
    await recordLoginFailure(null, 'rate_limit', clientIp);
    return { message: 'Çok fazla giriş denemesi yapıldı. 15 dakika sonra yeniden deneyin.' };
  }

  const parsed = loginSchema.safeParse({
    email: getFormString(formData, 'email'),
    password: getFormString(formData, 'password'),
  });

  if (!parsed.success) {
    return {
      message: 'Bilgilerinizi kontrol edin.',
      fieldErrors: getFieldErrors(parsed.error.issues),
    };
  }

  const user = await db.user.findUnique({
    where: { email: parsed.data.email },
    select: { id: true, passwordHash: true },
  });
  const hashToCheck = user?.passwordHash ?? dummyHash;
  let passwordMatches = false;

  try {
    passwordMatches = await verifyPassword(hashToCheck, parsed.data.password);
  } catch {
    passwordMatches = false;
  }

  if (!user || !user.passwordHash || !passwordMatches) {
    await recordLoginFailure(user?.id ?? null, 'credentials', clientIp);
    return { message: 'E-posta veya şifre hatalı.' };
  }

  const cookieStore = await cookies();
  const previousSessionToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  const cleanupOperations = [
    db.pendingLogin.deleteMany({ where: { userId: user.id } }),
  ];
  if (previousSessionToken && /^[A-Za-z0-9_-]{43}$/.test(previousSessionToken)) {
    cleanupOperations.push(
      db.session.deleteMany({ where: { tokenHash: hashSessionToken(previousSessionToken) } }),
    );
  }
  try {
    await db.$transaction(cleanupOperations);
  } catch {
    return { message: 'Giriş şu anda tamamlanamadı. Biraz sonra yeniden deneyin.' };
  }
  cookieStore.delete(SESSION_COOKIE_NAME);
  cookieStore.delete(PENDING_LOGIN_COOKIE_NAME);

  const totpSecret = await db.totpSecret.findUnique({
    where: { userId: user.id },
    select: { enabled: true },
  });
  if (totpSecret?.enabled) {
    const pendingToken = createSessionToken();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 5 * 60 * 1000);
    try {
      await db.$transaction([
        db.pendingLogin.deleteMany({ where: { expiresAt: { lt: now } } }),
        db.pendingLogin.create({
          data: { userId: user.id, tokenHash: hashSessionToken(pendingToken), expiresAt },
        }),
      ]);
    } catch {
      return { message: 'Giriş şu anda tamamlanamadı. Biraz sonra yeniden deneyin.' };
    }
    cookieStore.set(PENDING_LOGIN_COOKIE_NAME, pendingToken, getPendingLoginCookieOptions());
    redirect('/giris/iki-adim');
  }

  const token = createSessionToken();
  const now = new Date();
  const absoluteExpiresAt = new Date(now.getTime() + SESSION_ABSOLUTE_MS);

  try {
    await db.$transaction([
      db.session.create({
        data: {
          userId: user.id,
          tokenHash: hashSessionToken(token),
          expiresAt: new Date(Math.min(now.getTime() + SESSION_IDLE_MS, absoluteExpiresAt.getTime())),
          absoluteExpiresAt,
        },
      }),
      db.auditLog.create({
        data: {
          userId: user.id,
          action: 'login_succeeded',
          entity: 'auth',
          ipAddress: clientIp,
        },
      }),
    ]);
  } catch {
    return { message: 'Giriş şu anda tamamlanamadı. Biraz sonra yeniden deneyin.' };
  }

  cookieStore.set(SESSION_COOKIE_NAME, token, getSessionCookieOptions());
  const nextPath = getFormString(formData, 'next');
  redirect(isSafeNextPath(nextPath) ? nextPath : '/');
}

export async function logoutAction(): Promise<void> {
  if (!(await hasValidOrigin())) return;

  const clientIp = await getClientIp();
  const session = await getCurrentSession();
  if (session) {
    await db.$transaction([
      db.auditLog.create({
        data: { userId: session.user.id, action: 'logout', entity: 'auth', ipAddress: clientIp },
      }),
      db.session.deleteMany({ where: { id: session.id, userId: session.user.id } }),
    ]);
  }

  (await cookies()).delete(SESSION_COOKIE_NAME);
  redirect('/giris?cikis=1');
}

export async function logoutAllAction(): Promise<void> {
  if (!(await hasValidOrigin())) return;

  const clientIp = await getClientIp();
  const session = await getCurrentSession();
  if (session) {
    await db.$transaction([
      db.auditLog.create({
        data: {
          userId: session.user.id,
          action: 'logout_all',
          entity: 'auth',
          ipAddress: clientIp,
        },
      }),
      db.session.deleteMany({ where: { userId: session.user.id } }),
    ]);
  }

  (await cookies()).delete(SESSION_COOKIE_NAME);
  redirect('/giris?cikis-tum-cihazlar=1');
}

export async function refreshSessionAction(): Promise<number | null> {
  if (!(await hasValidOrigin())) return null;

  const session = await getCurrentSession();
  if (!session) return null;

  const now = new Date();
  const expiresAt = new Date(Math.min(now.getTime() + SESSION_IDLE_MS, session.absoluteExpiresAt.getTime()));
  const updated = await db.session.updateMany({
    where: {
      id: session.id,
      expiresAt: { gt: now },
      absoluteExpiresAt: { gt: now },
    },
    data: { expiresAt },
  });

  return updated.count === 1 ? expiresAt.getTime() : null;
}

