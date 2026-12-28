# FinAsist

Türkçe kişisel finans asistanı: gelir, gider, borç/taksit, bütçe, analiz ve raporlama takibi. Para birimi TRY'dir.

## Teknolojiler

- Next.js 16 (App Router)
- React 19 ve TypeScript (strict)
- Tailwind CSS 4
- ESLint ve Prettier
- Vitest, Testing Library ve Playwright

Sürümler `package.json` içinde tanımlıdır; `TEKNOLOJILER.md` ile uyumları ve güncel kararlı sürümler henüz doğrulanmamıştır.

## Gereksinimler

- Node.js 26 LTS
- npm

## Kurulum ve çalıştırma

```bash
npm ci
cp .env.example .env
npm run dev
```

Windows PowerShell'de örnek ortam dosyasını kopyalamak için:

```powershell
Copy-Item .env.example .env
```

Geliştirme sunucusu varsayılan olarak `http://localhost:3000` adresinde açılır.

## Kalite kontrolleri

```bash
npm run lint
npm run typecheck
npm run test
npm run test:e2e
npm run build
```

Uçtan uca testler için Playwright tarayıcıları kurulu olmalıdır. İlk kurulumda `npx playwright install` çalıştırın.

## Ortam değişkenleri

Gerekli yerel ve üretim değişkenleri `.env.example` içinde açıklamalıdır. Gerçek sırları `.env` veya sunucu sır deposunda tutun; bu dosyalar Git'e eklenmemelidir.

Üretimde başlangıçta Zod tabanlı ortam doğrulaması çalışır. Eksik veya hatalı `DATABASE_URL`, `APP_URL`, oturum/TOTP/cron sırları, SMTP ayarları uygulamanın açılmasını engeller.

Üretim derlemesi:

```bash
npm ci
npm run db:generate
npm run build
npm run start
```

Docker Compose ile üretim:

```bash
docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build
```

Yayın adımları, yedekleme ve geri alma planı `docs/yayin.md` dosyasındadır.

## Üretim dağıtım varlıkları

- `nginx/finasist.conf`: HTTP'den HTTPS'e yönlendirme, sertifika yolları, sıkıştırma ve güvenlik başlıkları
- `scripts/backup.sh`: GPG ile şifrelenmiş günlük PostgreSQL yedeği
- `scripts/restore.sh`: Onaylı, bakımlı ve doğrulanabilir geri yükleme
- `docker-compose.prod.yml`: Yeniden başlatma ve `/api/saglik` sağlık kontrolü
- `.env.production.example`: Üretim sırları için güvenli şablon

## Proje künyesi

- Proje adı: FinAsist
- Proje amacı: Türkçe kişisel finans takibi ve asistanı
- Hedef kullanıcılar: Her yaştan kullanıcı
- Para birimi: TRY

Kapak sayfası ile ayı künye alanları aynıdır: proje adı, amaç, hedef kullanıcılar ve para birimi yukarıdaki bilgilerle birebir eşleşir.

## Canlı yayın durumu

- Yerel çalışma adresi: http://localhost:3000
- Canlı URL: henüz canlıya alınmadı
- GitHub bağlantısı: https://github.com/sudenazalbayrak/finasist
