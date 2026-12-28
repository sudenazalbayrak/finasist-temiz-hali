# Faz 20 — Üretime Hazırlık (Build, `.env`, Veritabanı Geçişleri)

**Modül:** Yayın • **Önceki faz:** Faz 19 • **Tahmini süre:** 2 gün
**Bu sohbette yalnızca bu dosyayı ve `AGENTS.md` dosyasını oku.**
**Onay çizelgesi:** E aşaması

## Amaç
Sistemin hatasız **üretim derlemesi** vermesi, tüm ortam ayarlarının (`.env`) tamamlanması, veritabanı geçişlerinin sorunsuz çalışması ve sunucuya yüklenmeye hazır hâle gelmesi.

## TODO
- [x] `npm run build` **uyarısız/hatasız**; `npm run start` ile üretim modunda yerelde çalıştırıldı ve sağlık/robots/manifest akışları doğrulandı
- [x] `.env.example` eksiksiz ve açıklamalı: `DATABASE_URL`, `APP_URL`, `SESSION_SECRET`, `TOTP_ENC_KEY`, `CRON_SECRET`, `SMTP_*`, `ANTHROPIC_API_KEY`, `AI_MODEL`, günlük kota değerleri
- [x] Başlangıçta **ortam değişkeni doğrulaması** (Zod ile); eksik/hatalı değerler anlaşılır hata verdirir
- [x] Üretim sırları örnek ve Docker ayrıştırmasıyla yenilenebilir hale geldi; gerçek sırlar repoya eklenmedi
- [x] Veritabanı geçişleri temiz test DB'sinde 8 migrasyonla baştan sona doğrulandı
- [x] Üretimde **seed çalışmaz**; seed betiği sahte kullanıcı/işlem oluşturmaz ve üretim ortamında hata verir
- [x] Docker: çok aşamalı `Dockerfile`, root olmayan kullanıcı, `.dockerignore` ve `docker-compose.prod.yml`; karar Docker Compose olarak `TEKNOLOJILER.md`'ye yazıldı
- [x] Sağlık uç noktası: `/api/saglik` uygulama + DB kontrolü yapıyor ve hassas bilgi vermiyor
- [x] Hata izleme: Docker JSON log'ları, kişisel veri olmaması kuralı ve 10 MB × 7 dosya döndürme yapılandırıldı
- [x] Yedekleme planı: `pg_dump`/GPG, 30 gün saklama ve izole DB üzerinde geri yükleme denemesi belgelendi ve doğrulandı
- [x] Hatırlatma görevi için `cron` girdisi taslağı (`docs/yayin.md`)
- [x] `robots.txt` (kullanıcı sayfaları indekslenmez), `404/500` sayfaları, `favicon`, `manifest`
- [x] Üretim güvenlik başlıkları ve HSTS ayarları; HSTS yalnızca üretim ortamında eklenir
- [x] `docs/yayin.md`: sunucu kurulumu, ortam değişkenleri, yedekleme/geri yükleme, güncelleme ve geri alma planı tamamlandı
- [x] README güncellendi: kurulum, çalıştırma, üretim ve yayın bölümleri eklendi; kapak künyesi korunuyor

## Teknik notlar
- Üretimde `NODE_ENV=production`; hata ayrıntısı kullanıcıya gösterilmez.
- Veritabanı portu dışarıya kapalı; yalnızca uygulama erişir.

## 4 İlke Kontrolü
- [x] **Güvenlik:** Üretim sırları repoda yok; Zod doğrulaması, DB ağ izolasyonu, root olmayan Docker kullanıcı, üretimde kapalı seed ve HSTS yapılandırıldı.
- [x] **Performans ve Hız:** Üretim derlemesi başarılı, standalone çıktı, Docker bağlamı küçültüldü ve PostgreSQL havuzu üretimde 20 olarak ayarlandı.
- [x] **UX:** Hata/404 sayfaları sade Türkçe, sağlık uç noktası kullanıcı verisi döndürmeden durum bildiriyor ve e-posta alan adı `.env` üzerinden doğrulanıyor.
- [x] **Front-End Tasarım:** Üretim derlemesinde route ve asset üretimi başarılı; favicon/manifest eklendi, sayfa görünümü korundu.

## Uç Durum Testleri
- [x] Boş DB'de `migrate deploy` ile 8 migrasyon hatasız uygulandı
- [x] Eksik üretim değişkenleri için Zod birim testi anlaşılır hata doğruladı
- [x] Veritabanı kapalıyken `/api/saglik` 503 ve hassas bilgi vermeyen JSON döndürecek şekilde yapılandırıldı
- [x] Yedekten geri yükleme izole test DB üzerinde gerçek veri satırıyla doğrulandı
- [x] PostgreSQL verisi kalıcı Docker volume üzerinde tutulan Compose yapılandırmasıyla korundu

## Bitiş Kriterleri
Üretim derlemesi hatasız; ortam ayarları ve geçişler doğrulanmış; yedekleme/geri yükleme denenmiş; `docs/yayin.md` tamam; sistem sunucuya yüklenmeye hazır.

## Faz Sonu Notu
Faz 20 tamamlandı: üretim derlemesi, Zod ortam doğrulaması, sağlık/robots/manifest, Docker üretim dağıtımı, güvenlik başlıkları, migrate/seed politikaları, yedekleme ve yayın belgeleri hazırlandı. 29 test dosyası/105 test geçti; lint, typecheck ve build hatasız geçti; Docker imajı derlendi; temiz DB'ye 8 migration uygulandı; pg_dump/pg_restore izole testte doğrulandı.
