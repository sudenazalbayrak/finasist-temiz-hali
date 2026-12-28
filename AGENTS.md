# AGENTS.md — FinAsist Yapay Zekâ Çalışma Kuralları

Bu dosya, projede çalışan her yapay zekâ asistanı (Cursor, Claude Code, Copilot vb.) için bağlayıcıdır.
Her yeni sohbette ÖNCE bu dosyayı, SONRA yalnızca çalıştırılan faz dosyasını oku. Diğer faz dosyalarını okuma (bağlam şişmesini önlemek için).

## Proje
FinAsist: gelir-gider, borç/taksit, bütçe, yapay zekâ destekli analiz, tahmin, raporlama ve kişisel finans asistanı sunan web uygulaması.
Hedef kullanıcılar yaşlılar dâhil her yaştan insandır. Dil: Türkçe. Para birimi: TRY.

## Öncelik Sırası (çatışırsa üstteki kazanır)
1. **Güvenlik** → `.cursor/rules/01-guvenlik.mdc`
2. **Performans ve Hız** → `.cursor/rules/02-performans.mdc`
3. **Kullanıcı Deneyimi (UX)** → `.cursor/rules/03-ux.mdc`
4. **Front-End Tasarım Kalitesi** → `.cursor/rules/04-frontend-tasarim.mdc`

Her faz sonunda bu 4 ilkenin faz dosyasındaki "4 İlke Kontrolü" bölümü tek tek işaretlenmeden faz tamamlanmış sayılmaz.

## Teknoloji Yığını
Ayrıntı ve sürümler: `docs/yol-haritasi/TEKNOLOJILER.md`. Dosyada olmayan bir paketi kullanıcıya sormadan ekleme.

## Çalışma Düzeni
- Bir sohbet = bir faz. Faz dışına taşma; yapılması gereken ekstra iş varsa faz dosyasının sonuna "Not" olarak yaz.
- Faz için `faz-N-kisa-ad` adlı branch aç, küçük ve anlamlı commit'lerle ilerle, faz sonunda `main`'e birleştir ve push et.
- Commit mesajı: `faz-N: ne yapıldı` (Türkçe, kısa).
- Kod yazmadan önce kısa bir plan çıkar; bitirince şu komutları çalıştır ve hepsi hatasız geçmeli:
  `npm run lint && npm run typecheck && npm run test && npm run build`
- Hata varsa gizleme, düzelt. `// @ts-ignore`, `eslint-disable`, `any` ile sorunu örtme.
- Her fazın sonunda sistemi yerelde çalıştır, faz dosyasındaki uç durum testlerini dene.

## Kesin Yasaklar
- Gizli anahtar, şifre, token, API anahtarını koda veya GitHub'a koyma (yalnızca `.env`, örnek için `.env.example`).
- Para tutarını `float` ile tutma (kuruş cinsinden tamsayı kullan).
- `dangerouslySetInnerHTML`, `eval`, kullanıcı girdisiyle ham SQL birleştirme.
- Kullanıcı verisini `userId` ile filtrelemeden sorgulama.
- Kişisel/finansal veriyi `console.log` ile yazdırma.
- Yapay zekâ çıktısını doğrulamadan (Zod) veritabanına yazma.
- Uygulamada "kesin kazanç", "garanti getiri" veya belirli hisse/ürün tavsiyesi dili kullanma.

## Kod Standartları
- TypeScript `strict`. Sunucu tarafında tüm girdiler Zod ile doğrulanır.
- Varsayılan Server Component; `'use client'` yalnızca gerçekten gerektiğinde.
- Dosya/klasör adları `kebab-case`, bileşenler `PascalCase`, kullanıcıya görünen tüm metinler Türkçe.
- Her yeni özellik için en az bir test (birim veya uçtan uca).

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
