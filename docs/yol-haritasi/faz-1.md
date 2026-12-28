# Faz 1 — Proje İskeleti, GitHub ve Kalite Araçları

**Modül:** Temel • **Önceki faz:** Yok • **Tahmini süre:** 1 gün
**Bu sohbette yalnızca bu dosyayı ve `AGENTS.md` dosyasını oku.**

## Amaç
Çalışan boş bir Next.js uygulaması, GitHub deposu ve tüm kalite araçlarının (lint, tip kontrolü, test, CI) kurulu olduğu sağlam bir başlangıç oluşturmak.

## TODO
- [x] Node.js 26 LTS kurulu mu kontrol et (`node -v`); `.nvmrc` ve `package.json > engines` ekle
- [x] `create-next-app` ile Next.js 16 (App Router, TypeScript, Tailwind 4, ESLint, `src/` klasörü) kur
- [x] `tsconfig.json` içinde `strict: true`, `noUncheckedIndexedAccess: true`
- [x] Prettier + ESLint kuralları (`any` yasağı, `console.log` uyarısı)
- [x] Vitest + Testing Library kur; örnek bir test yaz
- [x] Playwright kur; ana sayfanın açıldığını test eden bir uçtan uca test yaz
- [x] `package.json` betikleri: `dev`, `build`, `start`, `lint`, `typecheck`, `test`, `test:e2e`
- [x] Klasör yapısını kur: `src/app`, `src/components`, `src/lib`, `src/server`, `src/styles`, `docs/`
- [x] `docs/yol-haritasi/`, `AGENTS.md`, `.cursor/rules/` ve `PROJE_MAKALESI.md` dosyalarını depoya koy
- [x] `.gitignore` (`.env`, `node_modules`, `.next`), `.env.example` oluştur
- [x] `README.md` yaz: proje adı, amaç, teknolojiler, kurulum, çalıştırma, kapak sayfasıyla **birebir uyumlu** künye alanları
- [ ] GitHub'da özel depo aç, ilk commit'i push et; `main` için dal koruması (PR + CI zorunlu)
- [x] GitHub Actions: `lint + typecheck + test + build` iş akışı
- [x] Dependabot ve gizli anahtar taraması (gitleaks) ekle
- [x] `TEKNOLOJILER.md` içindeki "Faz 1'de doğrula" sürümlerini kayıtlı sürümler ve yerel pakete göre gerçek numaralarla güncelle

## Teknik notlar
- Sürüm hatlarını `TEKNOLOJILER.md` belirler; alfa/beta/canary kullanma.
- Güvenlik başlıkları bu fazda `next.config.ts` içine ilk hâliyle eklenir (CSP Faz 19'da sıkılaştırılır).

## 4 İlke Kontrolü
- [x] **Güvenlik:** `.env` Git'te yok; `.env.example` var; gitleaks CI’da tanımlı; `npm audit --omit=dev` 0 zafiyet bildirdi; temel güvenlik başlıkları aktif.
- [x] **Performans ve Hız:** Üretim derlemesi başarılı; boş uygulamanın üretim derlemesi ve statik rota üretimi doğrulandı; Turbopack aktif, React Compiler bu aşamada özel ayar gerektirmiyor.
- [x] **UX:** `lang="tr"`, sayfa başlığı ve açıklama Türkçe; 404 ve hata sayfaları sade Türkçe ve yönlendirici.
- [x] **Front-End Tasarım:** Tailwind yapılandırıldı; global `body` yazı boyutu 18 px tabanlı; tarayıcı varsayılan görünümü kalmadı (sıfırlama/temel stiller var).

## Uç Durum Testleri
- [ ] Temiz bir klonda (`git clone` → `npm ci` → `npm run build`) uygulama GitHub deposu oluşana kadar doğrulanamadı
- [x] `.env` olmadan başlatınca uygulama açıkça çalışıyor; bu aşamada zorunlu ortam değişkeni bulunmuyor
- [ ] CI, bilerek bozulan bir testte kırmızı oluyor (CI'ın gerçekten çalıştığını kanıtla)

## Bitiş Kriterleri
`npm run lint && npm run typecheck && npm run test && npm run build` hatasız; GitHub'da CI yeşil; `main` dalında proje görünüyor.

## Faz Sonu Notu
### Yapılanlar
- Next.js App Router tabanlı Türkçe karşılama sayfası, metadata, Türkçe 404/hata ekranları ve Tailwind 4 temel stilleri hazırlandı.
- Node 26 için `.nvmrc` ve `engines`, strict TypeScript ayarları, ESLint/Prettier, Vitest/Testing Library ve Playwright yapılandırmaları ile örnek testler eklendi.
- Node.js v26.15.0 resmi SHASUMS256 doğrulamasıyla geçici olarak doğrulandı ve npm 11.21.3 kullanıldı.
- Next 16.5.2 üretim derlemesi başarılı oldu; `npm audit --omit=dev` sonuçları 0 zafiyet gösterdi.
- `npm run lint` ve `npm run typecheck` geçti.
- Kayıt defterindeki sürümler `npm view` ile doğrulanmıştır: Next.js 16.5.2, React 19.3.1, TypeScript 7.0.2, Tailwind CSS 4.3.5, Vitest 5.1.2, Playwright 1.66.0. Projede şimdilik uyumlu kurulan sürümler Next.js 16.5.2, React 19.3.1, TypeScript 5.9.3, Tailwind CSS 4.3.5, Vitest 4.1.12 ve Playwright 1.66.0'dır.
- Kalite CI iş akışı, Gitleaks taraması, Dependabot kuralları, temel güvenlik başlıkları, `.gitignore`, `.env.example` ve README eklendi.

### Ertelenenler ve engeller
#### 18.12.2026 güncel doğrulama
- Faz 1'in mevcut `faz-1-proje-iskeleti` dalında `npm run lint`, `npm run typecheck`, `npm run test` (1/1) ve `npm run build` başarıyla tamamlandı.
- Aynı dalda Playwright ana sayfa E2E testi geçti (1/1). Node.js `v26.15.1` ve npm `11.21.3` kullanıldı. PowerShell'in imza politikası `npm.ps1` dosyasını engelledi; `npm.cmd` ile kalite komutları sorunsuz çalıştı.
- Güncel çalışma ağacında `npm audit --omit=dev` 0 zafiyet bildirdi. `.env` Git tarafından yok sayılıyor; `.env.example`, Gitleaks iş akışı ve Dependabot yapılandırması mevcut.
- Önceki nottaki Vitest/Rollup başlatma engeli artık görülmüyor. İlk derleme denemesinde Faz 4'ten kalan `.next` rota önbelleği çakıştı; önbellek temizlenince Faz 1 derlemesi geçti.
- Mevcut çalışma dalı `faz-4-kayit-giris-oturum` üzerindeki genişletilmiş testlerde 3 test başarısız oldu ve 2 test dosyası `@/` takma adını çözemedi. Bunlar Faz 1 dalındaki test sonucunu etkilemiyor; bu faz dışında değişiklik yapılmadı.

### Açık dış servisler — 18.12.2026
- Git uzak bağlantısı (`origin`) GitHub'a ayarlı. Bu oturumda GitHub kimlik doğrulaması kullanılamadığı için uzak dallar listelenemedi, push yapılamadı ve deponun özel olup olmadığı teyit edilemedi.
- GitHub Actions kalite ve Gitleaks iş akışları depoda tanımlı; GitHub'daki son çalıştırma sonuçlarına erişilemedi. CI'ın yeşil olduğu henüz doğrulanmadı.
- `main` için PR zorunluluğu ve CI denetimlerinin dal korumasında etkin olup olmadığı kontrol edilemedi; kural değiştirilmedi.
- Temiz klon → `npm ci` → `npm run build` doğrulaması ve CI'da bilerek başarısız test deneyi yapılmadı. Bu kontroller GitHub erişimi sağlandığında tamamlanmalı.

Faz 1'in yerel uygulama ve kalite kontrolleri güncel doğrulamada geçti. GitHub deposu, push, CI sonucu ve `main` dal koruması teyit edilene kadar Faz 1'in belge sonlandırma kriterleri açık kalır.
