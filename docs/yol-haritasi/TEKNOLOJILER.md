# Teknolojiler ve Sürümler

> Son kontrol: 16.12.2026. Kesin sürüm numaraları `package.json` ve `package-lock.json` kaydından doğrulanmıştır.
> "Doğrulandı" sütunu, sürümün web'den kontrol edildiğini; "Faz 1'de doğrula" ise ana sürüm hattının planlandığını ve kurulumda teyit edileceğini gösterir.

## Çalışma zamanı ve çatı

| Alan | Teknoloji | Sürüm hattı | Durum | Not |
|---|---|---|---|---|
| Çalışma zamanı | Node.js | **26.15.0** | Doğrulandı | Node 26 LTS; `.nvmrc` 26 |
| Web çatısı | Next.js (App Router) | **16.5.2** | Doğrulandı | `package.json` ve `package-lock.json` |
| Arayüz | React | **19.3.1** | Doğrulandı | `package.json` ve `package-lock.json` |
| Dil | TypeScript | **5.9.3** | Doğrulandı | strict ve noUncheckedIndexedAccess |
| Paket yöneticisi | npm | **11.21.3** | Doğrulandı | Node 26 paket araçlarıyla uyumlu |

## Veri

| Alan | Teknoloji | Sürüm hattı | Durum | Not |
|---|---|---|---|---|
| Veritabanı | PostgreSQL | **18.x** | Doğrulandı | 18.x desteği 5 yıl sürer; 19 yeni çıktığı için proje 18.x ile başlar |
| ORM / geçişler | Prisma | **güncel kararlı ana sürüm** | Faz 1'de doğrula | Şema + migration, tip güvenli sorgular |
| Doğrulama | Zod | **4.x** | Faz 1'de doğrula | Tüm girdi/çıktı şemaları |

## Güvenlik

| Alan | Teknoloji | Sürüm hattı | Not |
|---|---|---|---|
| Şifre özeti | `@node-rs/argon2` | güncel kararlı | argon2id |
| 2 adımlı doğrulama | `otplib` | güncel kararlı | TOTP |
| Oturum | Kendi veritabanı tabanlı oturum (çerez) | — | Ayrıntı: Faz 4 |
| Tarama | `gitleaks`, `npm audit` | güncel | Faz 1 ve Faz 19 |

## Ön yüz

| Alan | Teknoloji | Sürüm hattı | Not |
|---|---|---|---|
| Stil | Tailwind CSS | **4.3.5** | Doğrulandı | Tasarım belirteçleri CSS değişkenleriyle |
| İkonlar | `lucide-react` | güncel kararlı | |
| Grafikler | Recharts | **3.x** | Dinamik yüklenir; tablo alternatifi zorunlu |
| Form | React Hook Form + Zod çözümleyici | güncel kararlı | |
| Tarih | Temporal API / `date-fns` | Node 26'da Temporal varsayılan | Tarayıcı desteği için `date-fns` ile başla |

## Yapay zekâ

| Alan | Teknoloji | Not |
|---|---|---|
| LLM | Claude API (`@anthropic-ai/sdk`) | Model adı `.env` içinde (`AI_MODEL`); hızlı ve ekonomik bir model seçilir. Kurulumda güncel model adı Anthropic dokümanından doğrulanır |
| Çıktı doğrulama | Zod | Yapılandırılmış (JSON) çıktı + doğrulama |
| Tahmin | Kural/istatistik tabanlı (hareketli ortalama, mevsimsellik) | LLM yalnızca yorum yazar; sayılar kodla hesaplanır |

## Test ve kalite

| Alan | Teknoloji | Not |
|---|---|---|
| Birim/bileşen testi | Vitest + Testing Library | |
| Uçtan uca test | Playwright | Kritik akışlar |
| Erişilebilirlik | `@axe-core/playwright` | Her sayfada |
| Performans | Lighthouse | Faz 19'da |
| Lint/biçim | ESLint (flat config) + Prettier | |
| CI | GitHub Actions | lint + typecheck + test + build |

## Yayın (Faz 20-21)

| Alan | Teknoloji | Not |
|---|---|---|
| Sunucu | Ubuntu Server LTS (VPS) | |
| Süreç yönetimi | Docker Compose | Faz 20'de seçildi: çok aşamalı Docker, root olmayan kullanıcı |
| Ters vekil + SSL | Nginx + Let's Encrypt (Certbot) | HTTPS zorunlu, HSTS |
| E-posta | SMTP (Nodemailer) | Hatırlatma ve şifre sıfırlama |
| Zamanlanmış görev | Sunucu `cron` → korumalı iç uç nokta | Hatırlatmalar için |
| Yedekleme | `pg_dump` + şifreli saklama | |
| İzleme | Sağlık uç noktası `/api/saglik` + çalışma süresi izleme | |

## Sürüm kuralları
- Yalnızca **LTS / kararlı** sürümler; alfa, beta, `canary` kullanılmaz.
- Bağımlılık ekleme/yükseltme ayrı bir commit'te ve `npm audit` temizken yapılır.
- Güvenlik yaması içeren küçük sürümler hemen uygulanır (özellikle Next.js ve PostgreSQL).
