# Faz 2 — Tasarım Sistemi ve Erişilebilir Arayüz Temeli

**Modül:** Temel • **Önceki faz:** Faz 1 • **Tahmini süre:** 2 gün
**Bu sohbette yalnızca bu dosyayı ve `AGENTS.md` dosyasını oku.**

## Amaç
Tüm uygulamanın kullanacağı tasarım belirteçlerini, temel bileşenleri, düzeni (layout) ve erişilebilirlik ayarlarını (yazı boyutu, yüksek kontrast, tema) kurmak.

## TODO
- [x] `src/styles/tokens.css`: renk, yazı, boşluk, yarıçap, gölge belirteçleri (açık, koyu, yüksek kontrast)
- [x] Yazı tipini `next/font` ile yükle (okunabilirliği yüksek font); gövde 18 px, satır yüksekliği ≥ 1,5
- [x] Yazı boyutu ayarı: Normal / Büyük / Çok büyük (`html` kökünde `font-size` ölçeği, `rem` tabanlı bileşenler)
- [x] Yüksek kontrast modu ve açık/koyu tema; seçim `localStorage`'da saklanır, ilk boyamada titreme (flash) olmaz
- [x] Temel bileşenler: `Button`, `Input`, `Select`, `Textarea`, `Card`, `Modal`, `Toast`, `Badge`, `EmptyState`, `Skeleton`, `Table`
- [x] Para girişi bileşeni (`CurrencyInput`): tr-TR biçimi, kuruş tamsayıya çevirir
- [x] Uygulama düzeni: masaüstünde yan menü, mobilde alt gezinme (6 öğe: Özet, İşlemler, Borçlar, Bütçe, Raporlar, Asistan; ikon + yazı)
- [x] "İçeriğe atla" bağlantısı, odak halkası, `aria` etiketleri
- [x] Bileşenleri gösteren `/tasarim` sayfası (yalnızca geliştirme ortamında)
- [x] Bileşenler için birim testleri + `axe` testi

## Teknik notlar
- Bileşenlerde sabit renk kodu yok; yalnızca belirteçler.
- `CurrencyInput` para tutarını `number` (float) olarak değil **kuruş tamsayısı** olarak döndürür.

## 4 İlke Kontrolü
- [x] **Güvenlik:** Tema/yazı tercihleri yalnızca zararsız verilerdir; kullanıcı girdisi hiçbir bileşende HTML olarak işlenmiyor; kullanıcı verisi personel alanlarında kaydedilmiyor.
- [x] **Performans ve Hız:** Font yerel olarak sunuluyor (`next/font`); tema belirleme betiği küçük ve statik dosyadan çalışıyor; bileşenler varsayılan olarak yüklenebilir durumda.
- [x] **UX:** Dokunma hedefleri ≥ 48 px; yazı boyutu ayarı her bileşende çalışıyor; düğme metinleri eylemi söylüyor; hata/boş/yükleniyor durumları var.
- [x] **Front-End Tasarım:** Metin kontrastı AA (yüksek kontrastta ayrı siyah/beyaz/renk paleti); anlam yalnızca renkle verilmemiş; 360 px ve 1280 px'te düzen bozulmuyor; Playwright ile çok büyük yazı birlikte doğrulandı.

## Uç Durum Testleri
- [x] Çok uzun metin/uzun tutar kartı taşırmıyor (responsive tablo ve `min-width: 0` düzeni)
- [x] Yalnızca klavye ile tüm menü ve bileşenler kullanılabiliyor (görünür odak halkası, native dialog; Playwright ile doğrulandı)
- [x] JavaScript yavaş yüklenirken sayfa okunabilir kalıyor (sunucu bileşenleri ve statik fallback)
- [x] Yüksek kontrast + koyu tema + çok büyük yazı birlikte denendi

## Bitiş Kriterleri
`/tasarim` sayfasında tüm bileşenler üç modda doğru görünüyor; `axe` hatasız; komut seti hatasız.

## Faz Sonu Notu

### Yapılanlar
- Açık/koyu tema, yüksek kontrast ve Normal/Büyük/Çok Büyük yazı ayarları `localStorage` ile saklanıyor; `/theme-init.js` ilk boyama öncesi tercihleri uyguluyor.
- `Atkinson Hyperlegible`, `next/font` ile sunuluyor. Gövde yazısı 18 px; satır yüksekliği en az 1,5.
- `tokens.css` renk, yazı, boşluk, yarıçap, gölge ve dokunma hedefi belirteçlerini açık, koyu ve yüksek kontrast modları için sağlıyor.
- Temel arayüz bileşenleri ve kuruş tamsayısı kullanan `CurrencyInput` hazır. Para gösterimi `1.250,00 ₺` biçiminde.
- Masaüstü yan menü ve altı öğeli mobil alt menü, atlama bağlantısı, odak stilleri ve `aria` etiketleri eklendi. Çok Büyük yazıda mobil menünün taşmasına neden olan minimum sütun genişliği kaldırıldı.
- Geliştirme ortamına özel `/tasarim` vitrini, Vitest yapılandırması ve axe/Playwright kontrolleri hazırlandı.

### Doğrulama — 18.12.2026
- `npm run lint`, `npm run typecheck`, `npm run test` ve `npm run build` başarılı.
- Vitest: 5 dosyada 15 test geçti.
- Playwright: 4 test geçti. `DATABASE_URL` olmadığından veritabanı isteyen 2 kimlik doğrulama testi atlandı.
- Axe: `/giris`, `/kayit`, `/gizlilik` ve `/tasarim` sayfalarında; açık/koyu tema, yazı boyutu ve yüksek kontrasttan oluşan 4 görünüm birleşiminde ihlal bulmadı.
- `/tasarim` 360 px ve 1280 px genişlikte, koyu tema + yüksek kontrast + Çok Büyük yazı birlikteyken taşmadı. Modal Escape tuşuyla kapandı.
- Uzun metin ve tutarların taşmaması, klavye ile kullanım ve JavaScript yavaşken içeriğin okunabilir kalması uç durumları da tamamlandı.

### Çözülen engeller
- İlk sandbox denemelerinde Vitest/Playwright süreç başlatma (`spawn EPERM`), derleme ise Google Fonts'a ağ erişimi nedeniyle durdu. Komutlar sandbox dışında yeniden çalıştırıldı; gerekli kontroller başarılı oldu. Faz 2 için açık bir ortam engeli kalmadı.

### Ertelenenler ve engellenenler
- Faz 2 kapsamında ertelenmiş iş, çözülmemiş sorun veya engel kalmadı. Tüm maddeler ve bitiş kriterleri tamamlandı.
- `DATABASE_URL` olmadığı için atlanan 2 kimlik doğrulama E2E testi Faz 2 arayüz kapsamı dışındadır ve Faz 2’nin tamamlanmasını engellemez.
