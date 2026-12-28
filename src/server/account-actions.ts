'use server';

import { hashPassword, verifyPassword } from '@/server/password-hashing';
import { after } from 'next/server';
import { revalidatePath } from 'next/cache';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { getFormString, normalizeEmail } from '@/lib/auth-validation';
import { isCommonPassword } from '@/lib/password-policy';
import { getPasswordResetReply, isPasswordResetUsable } from '@/lib/password-reset-security';
import {
  createSessionToken,
  getCurrentSession,
  getSessionCookieOptions,
  hashSessionToken,
  PENDING_LOGIN_COOKIE_NAME,
  SESSION_ABSOLUTE_MS,
  SESSION_COOKIE_NAME,
  SESSION_IDLE_MS,
} from '@/server/auth';
import { db } from '@/server/db';
import { reserveRateLimitAttempt } from '@/server/rate-limit';
import { getClientIp, hasValidOrigin } from '@/server/request-security';
import {
  createBackupCodes,
  createTotpSecret,
  createTotpUri,
  decryptTotpSecret,
  encryptTotpSecret,
  hashBackupCode,
  isValidTotp,
} from '@/server/totp-security';
import { createPasswordResetUrl, sendPasswordResetEmail, sendSecurityNotification } from '@/server/email';
import QRCode from 'qrcode';

const passwordSchema = z
  .string()
  .min(10, 'Şifreniz en az 10 karakter olmalı.')
  .max(128, 'Şifreniz en fazla 128 karakter olabilir.')
  .refine((value) => !isCommonPassword(value), 'Bu şifre çok sık kullanılıyor. Daha farklı bir şifre seçin.');
const emailSchema = z
  .string()
  .trim()
  .max(254, 'E-posta adresi en fazla 254 karakter olabilir.')
  .email('Geçerli bir e-posta adresi yazın.')
  .transform(normalizeEmail);

export type AccountActionState = {
  message?: string;
  fieldErrors?: Record<string, string>;
  setup?: { qrDataUrl: string; manualKey: string };
  backupCodes?: string[];
};

function getIssues(issues: Array<{ path: PropertyKey[]; message: string }>): Record<string, string> {
  const fieldErrors: Record<string, string> = {};
  for (const issue of issues) {
    const key = issue.path[0];
    if (typeof key === 'string' && !fieldErrors[key]) fieldErrors[key] = issue.message;
  }
  return fieldErrors;
}

function auditData(userId: string, action: string, ipAddress: string) {
  return {
    userId,
    action,
    entity: 'auth',
    ipAddress,
  };
}

export async function requestPasswordResetAction(
  _previousState: { message?: string },
  formData: FormData,
): Promise<{ message?: string }> {
  if (!(await hasValidOrigin())) return { message: 'İsteğiniz doğrulanamadı. Sayfayı yenileyip yeniden deneyin.' };

  const emailInput = getFormString(formData, 'email').trim().slice(0, 254);
  const ipAddress = await getClientIp();
  const canTryIp = await reserveRateLimitAttempt({
    scope: 'password-reset-ip',
    identity: ipAddress,
    limit: 10,
    windowMs: 15 * 60 * 1000,
  });
  const canTryEmail = await reserveRateLimitAttempt({
    scope: 'password-reset-email-ip',
    identity: emailInput.toLocaleLowerCase('en-US') + '\0' + ipAddress,
    limit: 5,
    windowMs: 15 * 60 * 1000,
  });
  if (!canTryIp || !canTryEmail) return getPasswordResetReply();

  const parsedEmail = emailSchema.safeParse(emailInput);
  if (!parsedEmail.success) return getPasswordResetReply();

  const user = await db.user.findUnique({
    where: { email: parsedEmail.data },
    select: { id: true, email: true },
  });
  if (!user) return getPasswordResetReply();

  const token = createSessionToken();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + 30 * 60 * 1000);
  await db.$transaction(async (tx) => {
    await tx.passwordResetToken.deleteMany({ where: { userId: user.id, usedAt: null } });
    return tx.passwordResetToken.create({
      data: { userId: user.id, tokenHash: hashSessionToken(token), expiresAt },
    });
  });

  const resetUrl = createPasswordResetUrl(token);
  // eslint-disable-next-line no-console -- Expose the reset link only in local development.
  if (process.env.NODE_ENV === 'development') console.log('Password reset URL:', resetUrl);
  after(async () => {
    try {
      await sendPasswordResetEmail(user.email, resetUrl);
    } catch (error) {
      console.error('Failed to send password reset email.', error);
    }
  });
  return getPasswordResetReply();
}

export async function resetPasswordAction(
  _previousState: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  if (!(await hasValidOrigin())) return { message: 'İsteğiniz doğrulanamadı. Sayfayı yenileyip yeniden deneyin.' };
  const token = getFormString(formData, 'token');
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) {
    return { message: 'Bağlantı geçersiz veya süresi dolmuş. Yeni bir bağlantı isteyin.' };
  }

  const canResetPassword = await reserveRateLimitAttempt({
    scope: 'password-reset-completion-ip',
    identity: await getClientIp(),
    limit: 10,
    windowMs: 15 * 60 * 1000,
  });
  if (!canResetPassword) {
    return { message: 'Bağlantı geçersiz veya süresi dolmuş. Yeni bir bağlantı isteyin.' };
  }
  const parsed = z
    .object({
      password: passwordSchema,
      confirmation: z.string().max(128),
    })
    .safeParse({
      password: getFormString(formData, 'password'),
      confirmation: getFormString(formData, 'confirmation'),
    });
  if (!parsed.success) {
    return { message: 'Şifrenizi kontrol edin.', fieldErrors: getIssues(parsed.error.issues) };
  }
  if (parsed.data.password !== parsed.data.confirmation) {
    return { message: 'Yeni şifreler eşleşmiyor. İki alanı da kontrol edin.' };
  }

  const tokenHash = hashSessionToken(token);
  const reset = await db.passwordResetToken.findUnique({
    where: { tokenHash },
    select: { id: true, userId: true, expiresAt: true, usedAt: true, user: { select: { email: true } } },
  });
  const now = new Date();
  if (!reset || !isPasswordResetUsable(reset, now)) {
    return { message: 'Bağlantı geçersiz veya süresi dolmuş. Yeni bir bağlantı isteyin.' };
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const ipAddress = await getClientIp();
  const completed = await db.$transaction(async (tx) => {
    const tokenUpdate = await tx.passwordResetToken.updateMany({
      where: { id: reset.id, userId: reset.userId, usedAt: null, expiresAt: { gt: now } },
      data: { usedAt: now },
    });
    if (tokenUpdate.count !== 1) return false;
    await tx.user.update({ where: { id: reset.userId }, data: { passwordHash } });
    await tx.session.deleteMany({ where: { userId: reset.userId } });
    await tx.pendingLogin.deleteMany({ where: { userId: reset.userId } });
    await tx.passwordResetToken.deleteMany({
      where: { userId: reset.userId, id: { not: reset.id } },
    });
    await tx.auditLog.create({ data: auditData(reset.userId, 'password_reset', ipAddress) });
    return true;
  });
  if (!completed) return { message: 'Bağlantı geçersiz veya süresi dolmuş. Yeni bir bağlantı isteyin.' };

  after(async () => {
    try {
      await sendSecurityNotification(reset.user.email, 'Hesabınızın şifresi yenilendi.');
    } catch {
      // E-posta gönderimi yanıtı bekletmez; SMTP ayarı yapılınca bildirim gönderilir.
    }
  });
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
  cookieStore.delete(PENDING_LOGIN_COOKIE_NAME);
  redirect('/giris?sifre=degisti');
}

export async function changePasswordAction(
  _previousState: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  if (!(await hasValidOrigin())) return { message: 'İsteğiniz doğrulanamadı. Sayfayı yenileyip yeniden deneyin.' };
  const session = await getCurrentSession();
  if (!session) redirect('/giris?oturum=sona-erdi');

  const parsed = z
    .object({
      currentPassword: z.string().min(1),
      password: passwordSchema,
      confirmation: z.string().max(128),
    })
    .safeParse({
      currentPassword: getFormString(formData, 'currentPassword'),
      password: getFormString(formData, 'password'),
      confirmation: getFormString(formData, 'confirmation'),
    });
  if (!parsed.success) return { message: 'Şifre bilgilerinizi kontrol edin.', fieldErrors: getIssues(parsed.error.issues) };
  if (parsed.data.password !== parsed.data.confirmation) {
    return { message: 'Yeni şifreler eşleşmiyor. İki alanı da kontrol edin.' };
  }
  if (parsed.data.currentPassword === parsed.data.password) {
    return { message: 'Yeni şifreniz mevcut şifrenizden farklı olmalı.' };
  }

  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: { email: true, passwordHash: true },
  });
  if (!user?.passwordHash || !(await verifyPassword(user.passwordHash, parsed.data.currentPassword))) {
    return { message: 'Mevcut şifreniz doğru değil.' };
  }
  const passwordHash = await hashPassword(parsed.data.password);
  const ipAddress = await getClientIp();
  await db.$transaction([
    db.user.update({ where: { id: session.user.id }, data: { passwordHash } }),
    db.session.deleteMany({ where: { userId: session.user.id } }),
    db.pendingLogin.deleteMany({ where: { userId: session.user.id } }),
    db.passwordResetToken.deleteMany({ where: { userId: session.user.id } }),
    db.auditLog.create({ data: auditData(session.user.id, 'password_changed', ipAddress) }),
  ]);

  after(async () => {
    try {
      await sendSecurityNotification(user.email, 'Hesabınızın şifresi değiştirildi.');
    } catch {
      // E-posta gönderimi yanıtı bekletmez.
    }
  });
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
  cookieStore.delete(PENDING_LOGIN_COOKIE_NAME);
  redirect('/giris?sifre=degisti');
}

const profileSchema = z.object({
  name: z.string().trim().min(1, 'Adınızı yazın.').max(80, 'Adınız en fazla 80 karakter olabilir.'),
  email: emailSchema,
  currency: z.literal('TRY'),
  emailNotifications: z.enum(['on', 'off']),
  currentPassword: z.string().max(128),
});

export async function updateProfileAction(
  _previousState: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  if (!(await hasValidOrigin())) return { message: 'İsteğiniz doğrulanamadı. Sayfayı yenileyip yeniden deneyin.' };
  const session = await getCurrentSession();
  if (!session) redirect('/giris?oturum=sona-erdi');

  const parsed = profileSchema.safeParse({
    name: getFormString(formData, 'name'),
    email: getFormString(formData, 'email'),
    currency: getFormString(formData, 'currency'),
    emailNotifications: getFormString(formData, 'emailNotifications') === 'on' ? 'on' : 'off',
    currentPassword: getFormString(formData, 'currentPassword'),
  });
  if (!parsed.success) return { message: 'Bilgilerinizi kontrol edin.', fieldErrors: getIssues(parsed.error.issues) };

  const emailChanged = parsed.data.email !== session.user.email;
  if (emailChanged) {
    const user = await db.user.findUnique({
      where: { id: session.user.id },
      select: { passwordHash: true },
    });
    if (
      !user?.passwordHash ||
      !parsed.data.currentPassword ||
      !(await verifyPassword(user.passwordHash, parsed.data.currentPassword))
    ) {
      return { message: 'E-posta adresini değiştirmek için mevcut şifrenizi doğrulayın.' };
    }
  }

  try {
    await db.user.update({
      where: { id: session.user.id },
      data: {
        name: parsed.data.name,
        email: parsed.data.email,
        currency: parsed.data.currency,
        emailNotifications: parsed.data.emailNotifications === 'on',
      },
    });
  } catch {
    return { message: 'Bu e-posta adresi başka bir hesaba bağlı olabilir. Bilgilerinizi kontrol edin.' };
  }

  if (emailChanged) {
    const oldEmail = session.user.email;
    after(async () => {
      try {
        await sendSecurityNotification(oldEmail, 'FinAsist hesabınızdaki e-posta adresi değiştirildi.');
      } catch {
        // E-posta gönderimi yanıtı bekletmez.
      }
    });
  }
  return { message: 'Profil bilgileriniz kaydedildi.' };
}

const accessibilitySchema = z.object({
  theme: z.enum(['light', 'dark']),
  textSize: z.enum(['normal', 'large', 'x-large']),
  highContrast: z.boolean(),
});

export async function saveAccessibilityPreferencesAction(input: unknown): Promise<boolean> {
  if (!(await hasValidOrigin())) return false;
  const session = await getCurrentSession();
  if (!session) return false;
  const parsed = accessibilitySchema.safeParse(input);
  if (!parsed.success) return false;
  await db.user.update({
    where: { id: session.user.id },
    data: parsed.data,
  });
  return true;
}

export async function beginTwoFactorAction(): Promise<AccountActionState> {
  if (!(await hasValidOrigin())) return { message: 'İsteğiniz doğrulanamadı. Sayfayı yenileyip yeniden deneyin.' };
  const session = await getCurrentSession();
  if (!session) redirect('/giris?oturum=sona-erdi');
  const allowed = await reserveRateLimitAttempt({
    scope: 'totp-setup-start',
    identity: session.user.id,
    limit: 5,
    windowMs: 60 * 60 * 1000,
  });
  if (!allowed) return { message: 'Çok fazla deneme yapıldı. Bir süre sonra yeniden deneyin.' };

  const existing = await db.totpSecret.findUnique({
    where: { userId: session.user.id },
    select: { enabled: true },
  });
  if (existing?.enabled) return { message: 'İki adımlı doğrulama zaten açık.' };

  try {
    const secret = createTotpSecret();
    const secretEnc = encryptTotpSecret(secret);
    const uri = createTotpUri(secret, session.user.email);
    const qrDataUrl = await QRCode.toDataURL(uri, {
      width: 288,
      margin: 2,
      errorCorrectionLevel: 'M',
    });
    await db.totpSecret.upsert({
      where: { userId: session.user.id },
      create: { userId: session.user.id, secretEnc, enabled: false },
      update: { secretEnc, enabled: false, verifiedAt: null },
    });
    await db.totpBackupCode.deleteMany({ where: { userId: session.user.id } });
    return { setup: { qrDataUrl, manualKey: secret } };
  } catch {
    return { message: 'Kurulum başlatılamadı. Güvenlik anahtarını ve ayarları kontrol edin.' };
  }
}

export async function confirmTwoFactorAction(
  _previousState: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  if (!(await hasValidOrigin())) return { message: 'İsteğiniz doğrulanamadı. Sayfayı yenileyip yeniden deneyin.' };
  const session = await getCurrentSession();
  if (!session) redirect('/giris?oturum=sona-erdi');

  const token = getFormString(formData, 'token').trim();
  const allowed = await reserveRateLimitAttempt({
    scope: 'totp-setup-check',
    identity: session.user.id,
    limit: 5,
    windowMs: 15 * 60 * 1000,
  });
  if (!allowed) return { message: 'Çok fazla yanlış kod girildi. 15 dakika sonra yeniden deneyin.' };
  const secretRow = await db.totpSecret.findUnique({
    where: { userId: session.user.id },
    select: { secretEnc: true, enabled: true },
  });
  if (!secretRow || secretRow.enabled || !/^[0-9]{6}$/.test(token)) {
    return { message: 'Kod geçerli değil. Uygulamadaki altı haneli kodu yeniden deneyin.' };
  }

  let valid = false;
  try {
    valid = await isValidTotp(decryptTotpSecret(secretRow.secretEnc), token);
  } catch {
    return { message: 'Kurulum doğrulanamadı. Lütfen yeniden başlatın.' };
  }
  if (!valid) return { message: 'Kod geçerli değil. Uygulamadaki altı haneli kodu yeniden deneyin.' };

  const backupCodes = createBackupCodes();
  const ipAddress = await getClientIp();
  await db.$transaction(async (tx) => {
    await tx.totpSecret.update({
      where: { userId: session.user.id },
      data: { enabled: true, verifiedAt: new Date() },
    });
    await tx.totpBackupCode.deleteMany({ where: { userId: session.user.id } });
    await tx.totpBackupCode.createMany({
      data: backupCodes.map(({ codeHash }) => ({ userId: session.user.id, codeHash })),
    });
    await tx.auditLog.create({ data: auditData(session.user.id, 'two_factor_enabled', ipAddress) });
  });
  revalidatePath('/hesap/guvenlik');
  return { message: 'İki adımlı doğrulama açıldı. Yedek kodlarınızı güvenli bir yere kaydedin.', backupCodes: backupCodes.map(({ code }) => code) };
}

const disableTwoFactorSchema = z.object({
  currentPassword: z.string().min(1, 'Mevcut şifrenizi yazın.').max(128),
  token: z.string().trim().min(1, 'Doğrulama kodunuzu yazın.').max(32),
});

export async function disableTwoFactorAction(
  _previousState: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  if (!(await hasValidOrigin())) return { message: 'İsteğiniz doğrulanamadı. Sayfayı yenileyip yeniden deneyin.' };
  const session = await getCurrentSession();
  if (!session) redirect('/giris?oturum=sona-erdi');
  const parsed = disableTwoFactorSchema.safeParse({
    currentPassword: getFormString(formData, 'currentPassword'),
    token: getFormString(formData, 'token'),
  });
  if (!parsed.success) return { message: 'Şifre ve doğrulama kodunuzu kontrol edin.', fieldErrors: getIssues(parsed.error.issues) };

  const allowed = await reserveRateLimitAttempt({
    scope: 'totp-disable',
    identity: session.user.id,
    limit: 5,
    windowMs: 15 * 60 * 1000,
  });
  if (!allowed) return { message: 'Çok fazla deneme yapıldı. 15 dakika sonra yeniden deneyin.' };
  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: { passwordHash: true },
  });
  if (!user?.passwordHash || !(await verifyPassword(user.passwordHash, parsed.data.currentPassword))) {
    return { message: 'Mevcut şifreniz doğru değil.' };
  }
  const secretRow = await db.totpSecret.findUnique({
    where: { userId: session.user.id },
    select: { secretEnc: true, enabled: true },
  });
  if (!secretRow?.enabled) return { message: 'İki adımlı doğrulama zaten kapalı.' };

  let valid = false;
  try {
    valid = await isValidTotp(decryptTotpSecret(secretRow.secretEnc), parsed.data.token);
  } catch {
    return { message: 'Doğrulama tamamlanamadı. Güvenlik ayarlarını kontrol edin.' };
  }
  const ipAddress = await getClientIp();
  const disabled = await db.$transaction(async (tx) => {
    if (!valid) {
      const backupCode = await tx.totpBackupCode.updateMany({
        where: {
          userId: session.user.id,
          codeHash: hashBackupCode(parsed.data.token),
          usedAt: null,
        },
        data: { usedAt: new Date() },
      });
      if (backupCode.count !== 1) return false;
    }
    const removed = await tx.totpSecret.deleteMany({
      where: { userId: session.user.id, enabled: true },
    });
    if (removed.count !== 1) throw new Error('Two-factor secret changed during verification.');
    await tx.totpBackupCode.deleteMany({ where: { userId: session.user.id } });
    await tx.auditLog.create({
      data: { ...auditData(session.user.id, 'two_factor_disabled', ipAddress), entity: 'security' },
    });
    return true;
  });
  if (!disabled) return { message: 'Doğrulama kodu doğru değil.' };
  revalidatePath('/hesap/guvenlik');
  return { message: 'İki adımlı doğrulama kapatıldı.' };
}

export async function verifyTwoFactorLoginAction(
  _previousState: { message?: string },
  formData: FormData,
): Promise<{ message?: string }> {
  if (!(await hasValidOrigin())) return { message: 'İsteğiniz doğrulanamadı. Sayfayı yenileyip yeniden deneyin.' };
  const token = getFormString(formData, 'token').trim();
  if (!/^[A-Za-z0-9 -]{6,32}$/.test(token)) return { message: 'Kod geçerli değil. Yeniden deneyin.' };

  const cookieStore = await cookies();
  const pendingToken = cookieStore.get(PENDING_LOGIN_COOKIE_NAME)?.value;
  if (!pendingToken || !/^[A-Za-z0-9_-]{43}$/.test(pendingToken)) redirect('/giris?oturum=sona-erdi');
  const tokenHash = hashSessionToken(pendingToken);
  const ipAddress = await getClientIp();
  const now = new Date();
  const pending = await db.pendingLogin.findFirst({
    where: { tokenHash, expiresAt: { gt: now } },
    select: { id: true, userId: true },
  });
  if (!pending) redirect('/giris?oturum=sona-erdi');

  const canTryUser = await reserveRateLimitAttempt({
    scope: 'totp-login-user',
    identity: pending.userId + '\0' + ipAddress,
    limit: 5,
    windowMs: 15 * 60 * 1000,
  });
  const canTryIp = await reserveRateLimitAttempt({
    scope: 'totp-login-ip',
    identity: ipAddress,
    limit: 30,
    windowMs: 15 * 60 * 1000,
  });
  if (!canTryUser || !canTryIp) {
    return { message: 'Çok fazla yanlış kod girildi. 15 dakika sonra yeniden deneyin.' };
  }
  const secretRow = await db.totpSecret.findUnique({
    where: { userId: pending.userId },
    select: { secretEnc: true, enabled: true },
  });
  if (!secretRow?.enabled) redirect('/giris?oturum=sona-erdi');

  let validTotp = false;
  try {
    validTotp = await isValidTotp(decryptTotpSecret(secretRow.secretEnc), token);
  } catch {
    return { message: 'Doğrulama yapılamadı. Lütfen yeniden deneyin.' };
  }

  const sessionToken = createSessionToken();
  const absoluteExpiresAt = new Date(now.getTime() + SESSION_ABSOLUTE_MS);
  let completed = false;
  try {
    completed = await db.$transaction(async (tx) => {
      if (!validTotp) {
        const backupCode = await tx.totpBackupCode.updateMany({
          where: { userId: pending.userId, codeHash: hashBackupCode(token), usedAt: null },
          data: { usedAt: now },
        });
        if (backupCode.count !== 1) return false;
      }
      const consumed = await tx.pendingLogin.deleteMany({ where: { id: pending.id, tokenHash } });
      if (consumed.count !== 1) throw new Error('Pending login already consumed.');
      await tx.session.create({
        data: {
          userId: pending.userId,
          tokenHash: hashSessionToken(sessionToken),
          expiresAt: new Date(Math.min(now.getTime() + SESSION_IDLE_MS, absoluteExpiresAt.getTime())),
          absoluteExpiresAt,
        },
      });
      await tx.auditLog.create({
        data: { ...auditData(pending.userId, 'login_succeeded', ipAddress), entity: 'auth' },
      });
      return true;
    });
  } catch {
    return { message: 'Giriş şu anda tamamlanamadı. Biraz sonra yeniden deneyin.' };
  }
  if (!completed) return { message: 'Kod geçerli değil. Yeniden deneyin.' };
  cookieStore.delete(PENDING_LOGIN_COOKIE_NAME);
  cookieStore.set(SESSION_COOKIE_NAME, sessionToken, getSessionCookieOptions());
  return redirect('/');
}

const deleteAccountSchema = z.object({
  currentPassword: z.string().min(1, 'Mevcut şifrenizi yazın.').max(128),
  confirmation: z.literal('HESABIMI SIL', { error: 'Hesabınızı silmek için onay metnini aynen yazın.' }),
});

export async function deleteAccountAction(
  _previousState: AccountActionState,
  formData: FormData,
): Promise<AccountActionState> {
  if (!(await hasValidOrigin())) return { message: 'İsteğiniz doğrulanamadı. Sayfayı yenileyip yeniden deneyin.' };
  const session = await getCurrentSession();
  if (!session) redirect('/giris?oturum=sona-erdi');

  const parsed = deleteAccountSchema.safeParse({
    currentPassword: getFormString(formData, 'currentPassword'),
    confirmation: getFormString(formData, 'confirmation'),
  });
  if (!parsed.success) return { message: 'Şifrenizi ve onay metnini kontrol edin.', fieldErrors: getIssues(parsed.error.issues) };
  const user = await db.user.findUnique({
    where: { id: session.user.id },
    select: { passwordHash: true },
  });
  if (!user?.passwordHash || !(await verifyPassword(user.passwordHash, parsed.data.currentPassword))) {
    return { message: 'Mevcut şifreniz doğru değil.' };
  }

  const ipAddress = await getClientIp();
  await db.$transaction(async (tx) => {
    await tx.auditLog.create({
      data: { action: 'account_deleted', entity: 'account', ipAddress },
    });
    await tx.user.delete({ where: { id: session.user.id } });
  });
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
  cookieStore.delete(PENDING_LOGIN_COOKIE_NAME);
  redirect('/giris?hesap=silindi');
}
