import nodemailer, { type Transporter } from 'nodemailer';
import { createHmac, timingSafeEqual } from 'node:crypto';

let transporter: Transporter | undefined;

function getTransporter(): Transporter {
  if (transporter) return transporter;

  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT ?? '587');
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!host || !Number.isInteger(port) || port < 1 || port > 65_535 || Boolean(user) !== Boolean(pass)) {
    throw new Error('SMTP yapılandırması eksik.');
  }

  const secure = port === 465;
  const requireTLS = process.env.SMTP_REQUIRE_TLS
    ? process.env.SMTP_REQUIRE_TLS.toLowerCase() === 'true'
    : process.env.NODE_ENV === 'production' && !secure;

  transporter = nodemailer.createTransport({
    host,
    port,
    secure,
    requireTLS,
    ...(user && pass ? { auth: { user, pass } } : {}),
    connectionTimeout: 8_000,
    greetingTimeout: 8_000,
    socketTimeout: 12_000,
  });
  return transporter;
}

function getSender(): string {
  const sender = process.env.SMTP_FROM;
  if (!sender) throw new Error('SMTP_FROM ayarı eksik.');
  return sender;
}

function getAppOrigin(): string {
  const appUrl = process.env.APP_URL ?? (process.env.NODE_ENV === 'development' ? 'http://localhost:3000' : '');
  const url = new URL(appUrl);
  if (url.username || url.password || url.search || url.hash || (url.protocol !== 'https:' && url.hostname !== 'localhost')) {
    throw new Error('APP_URL güvenli değil.');
  }
  return url.origin;
}

export function createPasswordResetUrl(token: string): string {
  const url = new URL('/sifre-sifirla', getAppOrigin());
  url.searchParams.set('token', token);
  return url.toString();
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export async function sendPasswordResetEmail(email: string, resetUrl: string): Promise<void> {
  await getTransporter().sendMail({
    from: getSender(),
    to: email,
    subject: 'FinAsist şifre sıfırlama bağlantısı',
    text:
      'Şifrenizi yenilemek için aşağıdaki bağlantıyı 30 dakika içinde açın:\n' +
      resetUrl +
      '\n\nBu işlemi siz yapmadıysanız e-postayı silebilirsiniz. Şifreniz değişmez.',
    html:
      '<div style=\"font-family:Arial,sans-serif;font-size:24px;line-height:1.6;color:#172824\">' +
      '<h1 style=\"font-size:30px\">Şifrenizi yenileyin</h1>' +
      '<p>Bu bağlantı 30 dakika geçerlidir.</p>' +
      '<p><a href=\"' +
      escapeHtml(resetUrl) +
      '\" style=\"display:inline-block;padding:16px 22px;background:#176b5d;color:#fff;text-decoration:none;border-radius:8px\">Yeni şifre belirle</a></p>' +
      '<p>Bu işlemi siz yapmadıysanız e-postayı silebilirsiniz. Şifreniz değişmez.</p>' +
      '</div>',
  });
}

export async function sendSecurityNotification(email: string, message: string): Promise<void> {
  await getTransporter().sendMail({
    from: getSender(),
    to: email,
    subject: 'FinAsist hesap güvenliği bildirimi',
    text: message + '\n\nBu işlemi siz yapmadıysanız hesabınıza girip şifrenizi yenileyin.',
    html:
      '<div style=\"font-family:Arial,sans-serif;font-size:24px;line-height:1.6;color:#172824\">' +
      '<h1 style=\"font-size:30px\">Hesap güvenliği bildirimi</h1><p>' +
      escapeHtml(message) +
      '</p><p>Bu işlemi siz yapmadıysanız hesabınıza girip şifrenizi yenileyin.</p></div>',
  });
}

export function createUnsubscribeToken(userId: string): string {
  const secret = process.env.UNSUBSCRIBE_SECRET;
  if (!secret) throw new Error('UNSUBSCRIBE_SECRET ayarı eksik.');
  return `${Buffer.from(userId).toString('base64url')}.${createHmac('sha256', secret).update(userId).digest('base64url')}`;
}

export function verifyUnsubscribeToken(token: string): string | null {
  const secret = process.env.UNSUBSCRIBE_SECRET;
  if (!secret) return null;
  const [encoded, signature, ...extra] = token.split('.');
  if (!encoded || !signature || extra.length) return null;
  let userId = '';
  try {
    userId = Buffer.from(encoded, 'base64url').toString('utf8');
  } catch {
    return null;
  }
  const expected = createHmac('sha256', secret).update(userId).digest();
  const actual = Buffer.from(signature, 'base64url');
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual)) return null;
  return userId;
}

export async function sendPaymentReminderEmail(
  email: string,
  title: string,
  amount: bigint | null,
  dueDate: Date,
  unsubscribeToken: string,
): Promise<void> {
  const due = dueDate.toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'long' });
  const amountText = amount
    ? new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(Number(amount) / 100)
    : '';
  const unsubscribeUrl = new URL('/api/bildirimler/unsubscribe', getAppOrigin());
  unsubscribeUrl.searchParams.set('token', unsubscribeToken);
  const subject = `${due} vadeli ödeme hatırlatması`;
  const text = `${title}${amountText ? ` — ${amountText}` : ''}\nVade: ${due}\nÖdeme takvimini aç: ${getAppOrigin()}/odemeler\nE-posta bildirimlerinden çık: ${unsubscribeUrl.toString()}`;
  const html =
    '<div style="font-family:Arial,sans-serif;font-size:24px;line-height:1.6;color:#172824">' +
    '<h1 style="font-size:30px">Ödeme hatırlatması</h1>' +
    `<p><strong>${escapeHtml(title)}</strong></p>` +
    (amountText ? `<p style="font-size:28px"><strong>${escapeHtml(amountText)}</strong></p>` : '') +
    `<p>Vade: ${escapeHtml(due)}</p>` +
    `<p><a href="${escapeHtml(`${getAppOrigin()}/odemeler`)}" style="display:inline-block;padding:16px 22px;background:#176b5d;color:#fff;text-decoration:none;border-radius:8px">Ödemeleri görüntüle</a></p>` +
    `<p><a href="${escapeHtml(unsubscribeUrl.toString())}">E-posta bildirimlerinden çık</a></p>` +
    '</div>';
  await getTransporter().sendMail({ from: getSender(), to: email, subject, text, html });
}
