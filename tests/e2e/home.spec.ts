import { randomUUID } from 'node:crypto';
import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

type AxePage = ConstructorParameters<typeof AxeBuilder>[0]['page'];

const hasDatabase = Boolean(process.env.DATABASE_URL);
const testPassword = 'Yeterli ve Özgün!2026';

test('giriş yapmamış kullanıcı korumalı ana sayfaya erişemez', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveURL(/\/giris\?next=%2F$/);
  await expect(page.getByRole('heading', { name: 'Giriş yapın' })).toBeVisible();
  await expect(page.getByLabel('E-posta adresi')).toBeVisible();
});

test('kayıt formu rıza seçeneklerini ve şifre gösterme düğmesini sunar', async ({ page }) => {
  await page.goto('/kayit');

  await expect(page.getByRole('heading', { name: 'Hesap oluşturun' })).toBeVisible();
  await expect(page.getByLabel('Adınız')).toBeVisible();
  await expect(page.getByLabel('E-posta adresi')).toBeVisible();
  await expect(page.getByLabel('Şifre', { exact: true })).toHaveAttribute('autocomplete', 'new-password');
  await expect(page.getByLabel(/Aydınlatma metnini/)).toBeVisible();
  await expect(page.getByLabel(/Açık rıza metninde/)).toBeVisible();

  await page.getByLabel('Şifre', { exact: true }).fill('Güçlü!BirŞifre2026');
  await expect(page.getByText('Şifre gücü: iyi')).toBeVisible();
  await page.getByRole('button', { name: 'Şifreyi göster' }).click();
  await expect(page.getByLabel('Şifre', { exact: true })).toHaveAttribute('type', 'text');
});

test('yardım sayfası sade soruları açılabilir biçimde sunar', async ({ page }) => {
  await page.goto('/yardim');

  await expect(page.getByRole('heading', { name: 'Sık sorulan sorular' })).toBeVisible();
  const firstQuestion = page.getByText(/Gelir veya gider nasıl eklerim\?/);
  await expect(firstQuestion).toBeVisible();
  await firstQuestion.click();
  await expect(
    page.getByText(/Ana ekrandaki “Ekle” düğmesine veya İşlemler menüsüne gidin/),
  ).toBeVisible();
});

test('klavye ile kayıt sayfasında temel alanlara ve düğmeye ulaşılır', async ({ page }) => {
  await page.goto('/kayit');

  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'İçeriğe atla' })).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');

  await expect(page.getByLabel('Adınız')).toBeFocused();
  await page.keyboard.type('Klavye Kullanıcısı');
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('E-posta adresi')).toBeFocused();
});

test('200% yakınlaştırma ve çok büyük yazıda halka açık sayfa taşmaz', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });

  for (const path of ['/giris', '/kayit', '/gizlilik', '/aydinlatma', '/yardim', '/tasarim']) {
    await page.goto(path);
    await page.evaluate(() => {
      const root = document.documentElement;
      root.dataset.textSize = 'x-large';
      root.dataset.theme = 'dark';
      root.dataset.contrast = 'high';
    });

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    const overflowingElements = hasHorizontalOverflow
      ? await page.evaluate(() => {
          document.querySelectorAll('nextjs-portal').forEach((portal) => portal.remove());
          return Array.from(document.body.querySelectorAll('*'))
            .filter((element) => element.tagName.toLowerCase() !== 'script')
            .map((element) => {
              const bounds = element.getBoundingClientRect();
              return {
                tag: element.tagName.toLowerCase(),
                className: element.getAttribute('class'),
                left: Math.round(bounds.left),
                right: Math.round(bounds.right),
              };
            })
            .filter(({ left, right }) => left < -1 || right > window.innerWidth + 1)
            .slice(0, 8);
        })
      : [];
    expect(
      hasHorizontalOverflow,
      `${path} sayfasında yatay taşma var: ${JSON.stringify(overflowingElements)}`,
    ).toBe(false);

    const results = await new AxeBuilder({ page: page as unknown as AxePage }).analyze();
    expect(results.violations).toEqual([]);
  }
});

test('yavaş 3G benzetiminde giriş ve yardım sayfası açılır', async ({ page, context }) => {
  test.setTimeout(60_000);
  const cdp = await context.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', {
    offline: false,
    latency: 500,
    downloadThroughput: (400 * 1024) / 8,
    uploadThroughput: (400 * 1024) / 8,
  });

  await page.goto('/giris', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'Giriş yapın' })).toBeVisible();
  await page.goto('/yardim', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('heading', { name: 'Sık sorulan sorular' })).toBeVisible();
});

test('halka açık sayfalar erişilebilir; mobil, yazı büyütme ve yüksek kontrast düzeni taşmıyor', async ({ page }) => {
  test.setTimeout(90_000);

  for (const path of [
    '/giris',
    '/kayit',
    '/gizlilik',
    '/aydinlatma',
    '/yardim',
    '/tasarim',
    '/sifremi-unuttum',
    '/bilinmeyen-sayfa',
  ]) {
    await page.goto(path);
    const results = await new AxeBuilder({ page: page as unknown as AxePage }).analyze();
    expect(results.violations).toEqual([]);
  }

  for (const viewport of [
    { width: 360, height: 800 },
    { width: 1280, height: 800 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/kayit');
    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    const overflowingElements = hasHorizontalOverflow
      ? await page.evaluate(() =>
          Array.from(document.body.querySelectorAll('*'))
            .map((element) => {
              const bounds = element.getBoundingClientRect();
              return {
                tag: element.tagName.toLowerCase(),
                className: element.getAttribute('class'),
                left: Math.round(bounds.left),
                right: Math.round(bounds.right),
              };
            })
            .filter(({ left, right }) => left < -1 || right > window.innerWidth + 1)
            .slice(0, 8),
        )
      : [];
    expect(
      hasHorizontalOverflow,
      `${viewport.width}px görünümünde taşan öğeler: ${JSON.stringify(overflowingElements)}`,
    ).toBe(false);
  }

  const appearanceModes = [
    { theme: 'light', textSize: 'normal', contrast: 'normal' },
    { theme: 'dark', textSize: 'normal', contrast: 'normal' },
    { theme: 'light', textSize: 'large', contrast: 'high' },
    { theme: 'dark', textSize: 'x-large', contrast: 'high' },
  ];

  await page.goto('/tasarim');
  for (const preferences of appearanceModes) {
    await page.evaluate((savedPreferences) => {
      localStorage.setItem('finasist-theme', savedPreferences.theme);
      localStorage.setItem('finasist-text-size', savedPreferences.textSize);
      localStorage.setItem('finasist-contrast', savedPreferences.contrast);
    }, preferences);
    await page.reload();

    await expect(page.locator('html')).toHaveAttribute('data-theme', preferences.theme);
    await expect(page.locator('html')).toHaveAttribute(
      'data-text-size',
      preferences.textSize,
    );
    await expect(page.locator('html')).toHaveAttribute(
      'data-contrast',
      preferences.contrast,
    );

    const results = await new AxeBuilder({ page: page as unknown as AxePage }).analyze();
    expect(results.violations).toEqual([]);
  }

  for (const viewport of [
    { width: 360, height: 800 },
    { width: 1280, height: 800 },
  ]) {
    await page.setViewportSize(viewport);
    const hasHorizontalOverflow = await page.evaluate(() => {
      document.querySelectorAll('nextjs-portal').forEach((portal) => portal.remove());
      return document.documentElement.scrollWidth > window.innerWidth;
    });
    const overflowingElements = hasHorizontalOverflow
      ? await page.evaluate(() =>
          Array.from(document.body.querySelectorAll('*'))
            .map((element) => {
              const bounds = element.getBoundingClientRect();
              return {
                tag: element.tagName.toLowerCase(),
                className: element.getAttribute('class'),
                left: Math.round(bounds.left),
                right: Math.round(bounds.right),
              };
            })
            .filter(({ left, right }) => left < -1 || right > window.innerWidth + 1)
            .slice(0, 8),
        )
      : [];
    expect(
      hasHorizontalOverflow,
      `${viewport.width}px görünümünde taşan öğeler: ${JSON.stringify(overflowingElements)}`,
    ).toBe(false);
  }

  await page.getByRole('button', { name: 'Pencere aç' }).click();
  const dialog = page.getByRole('dialog', { name: 'İşlem ekle' });
  await expect(dialog).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
});

test('kayıt, e-posta normalizasyonu, giriş ve çıkış akışı çalışır', async ({ page }) => {
  test.skip(!hasDatabase, 'Bu akış için uygulanmış Prisma geçişleri olan bir test veritabanı gerekir.');
  await page.setExtraHTTPHeaders({ 'x-forwarded-for': `198.51.100.${10 + Math.floor(Math.random() * 200)}` });
  const email = `faz4-${randomUUID()}@example.com`;

  await page.goto('/kayit');
  await page.getByLabel('Adınız').fill('Faz Dört');
  await page.getByLabel('E-posta adresi').fill(email);
  await page.getByLabel('Şifre', { exact: true }).fill(testPassword);
  await page.getByLabel(/Aydınlatma metnini/).check();
  await page.getByLabel(/Açık rıza metninde/).check();
  await page.getByRole('button', { name: 'Hesap oluştur' }).click();

  await expect(page.getByText('Merhaba, Faz Dört')).toBeVisible({ timeout: 10000 });
  await expect(page.getByRole('heading', { name: 'Özet' })).toBeVisible();
  await page.getByRole('button', { name: 'Turu atla' }).click();

  const sessionCookie = (await page.context().cookies()).find(
    (cookie) => cookie.name === 'finasist-session' || cookie.name === '__Host-finasist-session',
  );
  expect(sessionCookie).toMatchObject({ httpOnly: true, sameSite: 'Lax', path: '/' });
  await page.getByRole('button', { name: 'Bu cihazdan çıkış' }).click();
  await expect(page).toHaveURL(/\/giris\?cikis=1$/);
  await page.goBack();
  await expect(page).toHaveURL(/\/giris/);

  await page.goto('/kayit');
  await page.getByLabel('Adınız').fill('Faz Dört');
  await page.getByLabel('E-posta adresi').fill(email.toUpperCase());
  await page.getByLabel('Şifre', { exact: true }).fill(testPassword);
  await page.getByLabel(/Aydınlatma metnini/).check();
  await page.getByRole('button', { name: 'Hesap oluştur' }).click();
  await expect(page.locator('.auth-form__message')).toContainText('Kayıt tamamlanamadı');
  await expect(page.getByLabel('E-posta adresi')).toHaveValue(email.toUpperCase());

  await page.goto('/giris');
  await page.getByLabel('E-posta adresi').fill(email.toUpperCase());
  await page.getByLabel('Şifre', { exact: true }).fill(testPassword);
  await page.getByRole('button', { name: 'Giriş yap' }).click();
  await expect(page.getByText('Merhaba, Faz Dört')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Özet' })).toBeVisible();

  page.once('dialog', (dialog) => void dialog.accept());
  await page.getByRole('button', { name: 'Tüm cihazlardan çıkış' }).click();
  await expect(page).toHaveURL(/\/giris\?cikis-tum-cihazlar=1$/);
});

test('yanlış giriş mesajı geneldir ve 6. denemede hız sınırı uygulanır', async ({ page }) => {
  test.skip(!hasDatabase, 'Bu akış için uygulanmış Prisma geçişleri olan bir test veritabanı gerekir.');
  await page.setExtraHTTPHeaders({ 'x-forwarded-for': `198.51.100.${10 + Math.floor(Math.random() * 200)}` });
  await page.goto('/giris');
  await page.getByLabel('E-posta adresi').fill(`yok-${randomUUID()}@example.com`);
  await page.getByLabel('Şifre', { exact: true }).fill('Bu hesap mevcut değil');

  for (let attempt = 1; attempt <= 5; attempt += 1) {
    await page.getByRole('button', { name: 'Giriş yap' }).click();
    await expect(page.locator('.auth-form__message')).toContainText('E-posta veya şifre hatalı.');
  }

  await page.getByRole('button', { name: 'Giriş yap' }).click();
  await page.waitForTimeout(500);
  await expect(page.locator('.auth-form__message')).toContainText('15 dakika sonra yeniden deneyin.');
});

test('güvenlik başlıkları ve korumalı yanıt önbellek kapalıdır', async ({ request }) => {
  const response = await request.get('/', { maxRedirects: 0 });

  expect(response.status()).toBe(307);
  expect(response.headers()['content-security-policy']).toContain("script-src 'self' 'nonce-");
  expect(response.headers()['x-content-type-options']).toBe('nosniff');
  expect(response.headers()['cache-control']).toContain('no-store');
});