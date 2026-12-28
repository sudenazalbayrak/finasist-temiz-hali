# Faz 19 — Güvenlik Denetimi ve Performans Optimizasyonu

**Modül:** Tümü • **Önceki faz:** Faz 18 • **Tahmini süre:** 3 gün
**Bu sohbette yalnızca bu dosyayı ve `AGENTS.md` dosyasını oku.**

## Amaç
Uygulamayı yayına çıkmadan önce **bir saldırgan gibi** test etmek ve ölçülebilir hız hedeflerini sağlamak. Bu faz, onay çizelgesindeki D-c maddesinin (fonksiyonel test ve uç durumlar) ana kanıtıdır.

## TODO — Güvenlik
- [x] **Yetkilendirme taraması:** tüm Server Action ve API uçları listelenir; her birinde `requireUser` + `userId` filtresi doğrulanır (`docs/guvenlik-kontrol-listesi.md`)
- [ ] IDOR testleri: iki farklı kullanıcı hesabıyla, birinin kaynak ID'leriyle diğerinin verisine erişmeyi dene (işlem, borç, bütçe, hedef, rapor, sohbet, içgörü) (Manuel test bekleniyor)
- [x] **CSP'yi sıkılaştır** (üretimde nonce'lu, `unsafe-inline`/`unsafe-eval` yok); çerez ve güvenlik başlıkları denetimi (securityheaders.com benzeri yerel kontrol)
- [ ] XSS denemeleri: açıklama, kategori adı, hedef adı, borç adı alanlarına `<script>` ve `"><img onerror>` yaz (Manuel test bekleniyor)
- [ ] CSRF denemeleri: farklı `Origin` ile mutasyon isteği (Manuel test bekleniyor)
- [x] Hız sınırı denetimi: giriş, kayıt, sıfırlama, YZ, asistan, dışa aktarma, cron uç noktası
- [ ] SQL enjeksiyon denemeleri: arama/filtre alanlarına `' OR 1=1 --` vb. (Manuel test bekleniyor)
- [ ] Prompt injection test paketi (Faz 12, 13, 15, 17) yeniden çalıştırılır (Manuel test bekleniyor)
- [ ] `npm audit` temiz; `gitleaks` ile tüm geçmiş taranır; Git geçmişinde sır varsa döndür ve temizle (gitleaks ve geçmiş taraması manuel bekleniyor; `npm audit` temiz)
- [x] Bağımlılıkları güncel kararlı/yamalı sürümlere getir (özellikle Next.js ve PostgreSQL güvenlik yamaları); denetimde açık veren jsPDF yamalı sürüme yükseltildi
- [x] Hata sayfalarında teknik ayrıntı sızıntısı kontrolü (yığın izi, SQL hatası yok)
- [x] Log denetimi: şifre/token/tutar/e-posta/sohbet içeriği log'larda yok
- [x] OWASP Top 10 kontrol listesi ile eşleştirme tablosu (`docs/guvenlik-kontrol-listesi.md`)

## TODO — Performans
- [ ] Lighthouse (mobil) tüm ana sayfalarda: Performans ≥ 90, Erişilebilirlik ≥ 95, En İyi Uygulamalar ≥ 95 (Manuel test bekleniyor)
- [ ] Çekirdek metrikler: LCP ≤ 2,5 sn, INP ≤ 200 ms, CLS ≤ 0,1 (Manuel test bekleniyor)
- [ ] `next build` çıktısı ve paket analizi: sayfa başına ilk JS ≤ 170 KB (gzip); aşanlar için dinamik yükleme/sadeleştirme (Manuel paket analizi bekleniyor)
- [ ] Veritabanı: yavaş sorgu günlüğü açılır, `EXPLAIN ANALYZE` ile en ağır 10 sorgu gözden geçirilir; eksik indeksler eklenir (Manuel test bekleniyor)
- [ ] N+1 taraması; gereksiz sorgu/yeniden render azaltma (Manuel inceleme bekleniyor)
- [ ] Yük testi (ör. `autocannon`/`k6`): 50 eşzamanlı kullanıcı ana akışlarda hatasız ve hızlı (Manuel test bekleniyor)
- [ ] 100.000 işlemli veriyle özet, liste ve rapor sorguları ölçülür (Manuel test bekleniyor)
- [ ] Önbellek geçersiz kılma doğruluğu: işlem eklenince tüm ilgili ekranlar güncelleniyor (bayat veri yok) (Manuel test bekleniyor)
- [ ] Sonuçlar `docs/performans-raporu.md` dosyasında tablo olarak (önce/sonra) (Manuel ölçümler bekleniyor)

## Teknik notlar
- Bulgular önem sırasıyla düzeltilir; düzeltilmeyen bulgu varsa gerekçesi ve planı yazılır.
- Güvenlik düzeltmesi, performans iyileştirmesinden önce gelir.

## 4 İlke Kontrolü
- [ ] **Güvenlik:** Yetkilendirme matrisi %100; IDOR/XSS/CSRF/SQLi/prompt injection testleri başarısız saldırı sonucu veriyor; CSP sıkı; sır sızıntısı yok; `npm audit` temiz. (Manuel test bekleniyor)
- [ ] **Performans ve Hız:** Tüm hedef metrikler sağlanıyor; yavaş sorgu kalmadı; yük testi geçti; bayat önbellek yok. (Manuel test bekleniyor)
- [ ] **UX:** Optimizasyonlar kullanıcıya görünen davranışı bozmadı (iskelet ekranlar, iyimser güncellemeler hâlâ doğru); güvenlik mesajları sade ve yönlendirici. (Manuel test bekleniyor)
- [ ] **Front-End Tasarım:** Sıkı CSP görünümü bozmadı (satır içi stil/yazı tipleri yükleniyor); görsel regresyon yok; `axe` hâlâ hatasız. (Manuel test bekleniyor)

## Uç Durum Testleri
- [ ] Oturum açıkken şifre değiştirme → diğer cihazdaki oturum düşüyor (Manuel test bekleniyor)
- [ ] Aynı anda iki sekmeden aynı işlemi düzenleme/silme (çakışma) (Manuel test bekleniyor)
- [ ] Veritabanı geçici kapanınca kullanıcıya sade hata, uygulamanın çökmemesi (Manuel test bekleniyor)
- [x] Çok büyük istek gövdesi (örn. 10 MB) reddediliyor
- [ ] Tüm fonksiyonların elle genel gözden geçirilmesi (kayıt → rapor → silme) (Manuel test bekleniyor)

## Bitiş Kriterleri
Güvenlik kontrol listesi ve performans raporu tamam; tüm hedefler sağlanmış; komut seti hatasız; `faz-19-tamam` etiketi atılmış.

## Faz Sonu Notu
Otomatik güvenlik kontrollerinde tüm Server Action/API yolları ve veri kapsamları eşleştirildi; üretim CSP/başlık testleri, API gövde sınırı ve hız sınırı düzeltmeleri eklendi. `npm audit` jsPDF açığı giderildikten sonra 0 bilinen açık raporladı. Performans raporu ve OWASP eşleştirmesi oluşturuldu.

Doğrulama: lint ve typecheck başarılı; build ilk denemelerde kilit/tür hatası verdi, düzeltme sonrası başarılı. Unit testlerin ilk tam çalıştırmasında 102 test geçti; düzeltilen gövde testi dosyasındaki 3 test hedefli tekrar çalıştırmada geçti (tam paket tekrar çalıştırılmadı). Playwright 8 geçti, 4 atlandı. Gitleaks yok; Git geçmişi, gerçek hesaplarla IDOR/XSS/CSRF/SQLi/prompt injection, Lighthouse/Core Web Vitals, DB/yük/100.000 işlem ve manuel UX testleri bekliyor. İlgili maddeler `[ ]` bırakıldı. Faz 19 tamamlanmış sayılmıyor; Faz 20'ye geçilmedi.
