import { randomUUID } from 'node:crypto';
import { Pool } from 'pg';
import { generate } from 'otplib';
import { expect, test, type APIRequestContext, type Page } from '@playwright/test';

const hasDatabase = Boolean(process.env.DATABASE_URL);
const originalPassword = 'Yeterli ve Özgün!2026';
const resetPassword = 'Yeni ve Güçlü!2026';

type MailpitRecipient = string | { Address: string };
type MailpitMessageSummary = { ID: string; To: MailpitRecipient[] };
type MailpitMessageList = { messages: MailpitMessageSummary[] };
type MailpitMessageDetails = { Text: string; HTML: string };

function getTestIp(): string {
  return `198.51.100.${10 + Math.floor(Math.random() * 200)}`;
}

async function dismissOnboarding(page: Page) {
  const onboarding = page.locator('dialog.onboarding[open]');
  await onboarding.waitFor({ state: 'visible', timeout: 5000 }).catch(() => {});
  if (await onboarding.isVisible()) {
    const closeBtn = onboarding
      .getByRole('button', { name: /atla|kapat|geç|bitir|başla/i })
      .first();
    if (await closeBtn.isVisible()) {
      await closeBtn.click();
    } else {
      await page.keyboard.press('Escape');
    }
    await expect(onboarding).toBeHidden();
  }
}

async function registerUser(page: Page, email: string) {
  await page.goto('/kayit');
  await page.getByLabel('Adınız').fill('Faz Beş Testi');
  await page.getByLabel('E-posta adresi').fill(email);
  await page.getByLabel('Şifre', { exact: true }).fill(originalPassword);
  await page.getByLabel(/Aydınlatma metnini/).check();
  await page.getByLabel(/Açık rıza metninde/).check();
  await page.getByRole('button', { name: 'Hesap oluştur' }).click();
  await expect(page.getByRole('heading', { name: 'Özet', exact: true })).toBeVisible();
}

async function login(page: Page, email: string, password = originalPassword) {
  await page.goto('/giris');
  await page.getByLabel('E-posta adresi').fill(email);
  await page.getByLabel('Şifre', { exact: true }).fill(password);
  await page.getByRole('button', { name: 'Giriş yap' }).click();
}

async function waitForResetLink(request: APIRequestContext, email: string): Promise<string> {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    const listResponse = await request.get('http://127.0.0.1:8025/api/v1/messages');
    const messageList = (await listResponse.json()) as MailpitMessageList;
    const message = messageList.messages.find(({ To }) =>
      To.some((recipient) =>
        typeof recipient === 'string'
          ? recipient.toLocaleLowerCase('en-US') === email.toLocaleLowerCase('en-US')
          : recipient.Address.toLocaleLowerCase('en-US') === email.toLocaleLowerCase('en-US'),
      ),
    );
    if (message) {
      const detailResponse = await request.get(
        `http://127.0.0.1:8025/api/v1/message/${encodeURIComponent(message.ID)}`,
      );
      const details = (await detailResponse.json()) as MailpitMessageDetails;
      const resetUrl = `${details.Text}\n${details.HTML}`.match(
        /https?:\/\/[^\s"<>]+\/sifre-sifirla\?token=[A-Za-z0-9_-]{43}/,
      )?.[0];
      if (resetUrl) return resetUrl;
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error('Yerel posta kutusunda sıfırlama bağlantısı bulunamadı.');
}

test('şifre sıfırlama, JSON/CSV dışa aktarma ve hesap silme akışları çalışır', async ({
  page,
  request,
}) => {
  test.skip(
    !hasDatabase,
    'Bu akış için uygulanmış Prisma geçişleri olan bir test veritabanı gerekir.',
  );
  test.setTimeout(120_000);
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const email = `faz5-reset-${randomUUID()}@example.com`;
  let userId: string | undefined;

  try {
    await page.setExtraHTTPHeaders({ 'x-forwarded-for': getTestIp() });
    await registerUser(page, email);
    const userResult = await pool.query<{ id: string }>(
      'SELECT "id" FROM "User" WHERE "email" = $1',
      [email],
    );
    userId = userResult.rows[0]?.id;
    expect(userId).toBeTruthy();

    await page.goto('/sifremi-unuttum');
    await page.getByLabel('E-posta adresi').fill(`yok-${randomUUID()}@example.com`);
    await page.getByRole('button', { name: 'Sıfırlama bağlantısı gönder' }).click();
    await expect(page.locator('p[role="status"]')).toHaveText(
      'E-posta kayıtlıysa sıfırlama bağlantısını gönderdik.',
    );

    await page.getByLabel('E-posta adresi').fill(email);
    await page.getByRole('button', { name: 'Sıfırlama bağlantısı gönder' }).click();
    await expect(page.locator('p[role="status"]')).toHaveText(
      'E-posta kayıtlıysa sıfırlama bağlantısını gönderdik.',
    );
    const resetUrl = await waitForResetLink(request, email);
    const resetToken = new URL(resetUrl).searchParams.get('token');
    expect(resetToken).toMatch(/^[A-Za-z0-9_-]{43}$/);

    await page.goto(`/sifre-sifirla?token=${encodeURIComponent(resetToken ?? '')}`);
    await page.getByLabel('Yeni şifre', { exact: true }).fill(resetPassword);
    await page.getByLabel('Yeni şifreyi yeniden yazın').fill(resetPassword);
    await page.getByRole('button', { name: 'Yeni şifreyi kaydet' }).click();
    await expect(page).toHaveURL(/\/giris\?sifre=degisti$/);

    await page.goto(`/sifre-sifirla?token=${encodeURIComponent(resetToken ?? '')}`);
    await page.getByLabel('Yeni şifre', { exact: true }).fill(originalPassword);
    await page.getByLabel('Yeni şifreyi yeniden yazın').fill(originalPassword);
    await page.getByRole('button', { name: 'Yeni şifreyi kaydet' }).click();
    await expect(page.locator('.auth-form__message')).toContainText(
      'Bağlantı geçersiz veya süresi dolmuş',
    );

    await login(page, email, resetPassword);
    await expect(page.getByRole('heading', { name: 'Özet', exact: true })).toBeVisible();
    const jsonResponse = await page.request.get('/api/hesap/veri-indir?format=json');
    expect(jsonResponse.status()).toBe(200);
    const jsonExport = (await jsonResponse.json()) as {
      profile: { email: string; theme: string; highContrast: boolean };
      data: Record<string, unknown[]>;
    };
    expect(jsonExport.profile).toMatchObject({ email, theme: 'light', highContrast: false });
    expect(jsonExport.data).toHaveProperty('transactions');

    const csvResponse = await page.request.get('/api/hesap/veri-indir?format=csv');
    expect(csvResponse.status()).toBe(200);
    expect(csvResponse.headers()['content-type']).toContain('text/csv');
    expect(await csvResponse.text()).toContain(`"profile","${userId}","email","${email}"`);

    await page.goto('/hesap/hesap-sil');
    await dismissOnboarding(page);
    await page.getByLabel('Mevcut şifre').fill(resetPassword);
    await page.getByLabel('Onaylamak için HESABIMI SIL yazın').fill('HESABIMI SIL');
    await page.getByRole('button', { name: 'Hesabımı ve verilerimi sil' }).click();
    await expect(page).toHaveURL(/\/giris\?hesap=silindi$/);
    await page.goto('/hesap');
    await expect(page).toHaveURL(/\/giris\?(oturum=sona-erdi|next=%2Fhesap)$/);

    const deletedUser = await pool.query<{ id: string }>(
      'SELECT "id" FROM "User" WHERE "id" = $1',
      [userId],
    );
    const remainingSessions = await pool.query<{ count: string }>(
      'SELECT COUNT(*)::text AS "count" FROM "Session" WHERE "userId" = $1',
      [userId],
    );
    const remainingTransactions = await pool.query<{ count: string }>(
      'SELECT COUNT(*)::text AS "count" FROM "Transaction" WHERE "userId" = $1',
      [userId],
    );
    expect(deletedUser.rows).toHaveLength(0);
    expect(remainingSessions.rows[0]?.count).toBe('0');
    expect(remainingTransactions.rows[0]?.count).toBe('0');
  } finally {
    if (userId) await pool.query('DELETE FROM "User" WHERE "id" = $1', [userId]);
    await pool.end();
  }
});

test('TOTP, tek kullanımlık yedek kod ve yanlış giriş bekletmesi çalışır', async ({ page }) => {
  test.skip(
    !hasDatabase,
    'Bu akış için uygulanmış Prisma geçişleri olan bir test veritabanı gerekir.',
  );
  test.setTimeout(120_000);
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  const email = `faz5-totp-${randomUUID()}@example.com`;
  let userId: string | undefined;

  try {
    await page.setExtraHTTPHeaders({ 'x-forwarded-for': getTestIp() });
    await registerUser(page, email);
    const userResult = await pool.query<{ id: string }>(
      'SELECT "id" FROM "User" WHERE "email" = $1',
      [email],
    );
    userId = userResult.rows[0]?.id;
    expect(userId).toBeTruthy();

    await page.goto('/hesap/guvenlik');
    await dismissOnboarding(page);
    await page.getByRole('button', { name: 'İki adımlı doğrulamayı aç' }).click();
    await expect(
      page.getByRole('img', { name: 'İki adımlı doğrulama kurulumu için QR kodu' }),
    ).toBeVisible();
    const secret = await page.locator('.totp-setup__key').innerText();
    const currentCode = await generate({ secret });
    await page.getByLabel('Altı haneli doğrulama kodu').fill(currentCode);
    await page.getByRole('button', { name: 'Kurulumu doğrula ve aç' }).click();
    await expect(
      page.getByRole('heading', { name: 'Yedek kodlarınızı şimdi kaydedin' }),
    ).toBeVisible();
    const backupCode = (await page.locator('.backup-codes code').allInnerTexts())[0];
    expect(backupCode).toMatch(/^[A-F0-9]{16}$/);

    await page.goto('/');
    await dismissOnboarding(page);
    await page.getByRole('button', { name: 'Bu cihazdan çıkış' }).click();
    await login(page, email);
    await expect(page).toHaveURL(/\/giris\/iki-adim$/);
    await page.getByLabel('Doğrulama kodu veya yedek kod').fill(backupCode ?? '');
    await page.getByRole('button', { name: 'Giriş yap' }).click();
    await expect(page.getByRole('heading', { name: 'Özet', exact: true })).toBeVisible();

    await page.goto('/');
    await dismissOnboarding(page);
    await page.getByRole('button', { name: 'Bu cihazdan çıkış' }).click();
    await login(page, email);
    await expect(page).toHaveURL(/\/giris\/iki-adim$/);
    await page.getByLabel('Doğrulama kodu veya yedek kod').fill(backupCode ?? '');
    await page.getByRole('button', { name: 'Giriş yap' }).click();
    await expect(page.locator('.auth-form__message')).toContainText('Kod geçerli değil');
    await page.getByLabel('Doğrulama kodu veya yedek kod').fill(await generate({ secret }));
    await page.getByRole('button', { name: 'Giriş yap' }).click();
    await expect(page.getByRole('heading', { name: 'Özet', exact: true })).toBeVisible();

    await page.goto('/');
    await dismissOnboarding(page);
    await page.getByRole('button', { name: 'Bu cihazdan çıkış' }).click();
    await page.setExtraHTTPHeaders({ 'x-forwarded-for': getTestIp() });
    await login(page, email);
    await expect(page).toHaveURL(/\/giris\/iki-adim$/);
    const validCode = await generate({ secret });
    const invalidCode = validCode === '000000' ? '000001' : '000000';
    for (let attempt = 0; attempt < 6; attempt += 1) {
      await page.getByLabel('Doğrulama kodu veya yedek kod').fill(invalidCode);
      const [response] = await Promise.all([
        page.waitForResponse((res) => res.request().method() === 'POST'),
        page.getByRole('button', { name: 'Giriş yap' }).click(),
      ]);
      expect(response.status()).toBeLessThan(500);
      await expect(page.getByRole('button', { name: 'Giriş yap' })).toBeEnabled();
      if (attempt < 5) {
        await expect(page.locator('.auth-form__message')).toContainText('Kod geçerli değil');
      } else {
        await expect(page.locator('.auth-form__message')).toContainText(
          '15 dakika sonra yeniden deneyin',
        );
      }
    }
  } finally {
    if (userId) await pool.query('DELETE FROM "User" WHERE "id" = $1', [userId]);
    await pool.end();
  }
});