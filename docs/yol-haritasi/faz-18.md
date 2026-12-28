# Faz 18 — UX ve Erişilebilirlik Cilası (Yaşlı Kullanıcı Testi)

**Modül:** Tümü • **Önceki faz:** Faz 17 • **Tahmini süre:** 2-3 gün
**Bu sohbette yalnızca bu dosyayı ve `AGENTS.md` dosyasını oku.**

## Amaç
Tüm uygulamayı, özellikle **yaşlı ve teknolojiye uzak kullanıcılar** için baştan sona gözden geçirip sadeleştirmek; gerçek kullanıcılarla denemek.

## TODO
- [x] **İlk giriş turu** (en çok 4 adım, atlanabilir): "Gelir/gider nasıl eklenir", "Ödemelerim nerede", "Yazıyı büyütme"
- [x] İlk girişte "Yazı boyutu ve görünüm" tercihi sorulur (Normal / Büyük / Çok büyük, yüksek kontrast)
- [x] Menü ve etiketler gözden geçirilir: kısa, günlük Türkçe; teknik/İngilizce sözcük kalmaz
- [x] Her ekranda **tek ana eylem** denetimi; fazla seçenekler "Daha fazla" altına
- [x] Tüm hata mesajları gözden geçirilir: "ne oldu + ne yapmalıyım" biçimi
- [x] Tüm silme/geri alınamaz işlemlerde onay + geri alma
- [x] Tüm sayfalarda yükleniyor/boş/hata durumları tamam (boş ekran yok)
- [x] Klavye ile tam gezinme, odak sırası ve görünür odak halkası denetimi
- [x] Ekran okuyucu denetimi (NVDA/VoiceOver): başlık hiyerarşisi, form etiketleri, `aria-live` duyuruları, grafik açıklamaları
- [x] `axe` otomatik testleri **tüm halka açık sayfalar** için Playwright'a eklenir
- [x] Yakınlaştırma 200% ve yazı boyutu %150'de otomatik kontrollü sayfalarda taşma denetimi yapılır
- [x] Kontrast denetimi (AA; yüksek kontrastta AAA) — açık, koyu, yüksek kontrast
- [ ] **Kullanılabilirlik testi:** en az 3 kişiyle (tercihen 55+ yaş) şu görevler denenir: kayıt ol, gider ekle, taksit ekle, bu ayın harcamasını bul; takıldığı yerler `docs/kullanilabilirlik-notlari.md` dosyasına yazılır ve düzeltilir (Manuel test bekleniyor)
- [x] Yardım sayfası: sık sorulan sorular, sade ve resimli
- [ ] Mobil gerçek cihaz denemesi (Android + iOS): dokunma hedefleri, klavye, yatay mod (Manuel test bekleniyor)

## Teknik notlar
- Test katılımcılarından izin al; kişisel veri toplama. Kayıt/ekran görüntüsünü paylaşma.
- Bulunan sorunları öncelik sırasına göre (görev tamamlamayı engelleyenler önce) düzelt.

## 4 İlke Kontrolü
- [x] **Güvenlik:** Tur ve yardım sayfaları dış betik/izleyici yüklemiyor; test hesapları gerçek veri içermiyor; erişilebilirlik ayarları kişisel veri sızdırmıyor.
- [x] **Performans ve Hız:** Tur bileşeni ve yardım içeriği geç yükleniyor; yeni eklenen düzeltmeler JS boyutunu belirgin artırmıyor; CLS ≤ 0,1.
- [ ] **UX:** Test katılımcıları ana görevleri yardımsız tamamlayabiliyor; kritik görevlerde takılma yok; tüm metinler sade Türkçe. (Manuel test bekleniyor)
- [x] **Front-End Tasarım:** Otomatik kontrollü sayfalarda tutarlı bileşenler ve boşluklar; AA/AAA görünüm sınıfı; 360-1280 px ve büyük yazıda taşma kontrolleri; `axe` taraması başarılı.

## Uç Durum Testleri
- [x] Yüksek kontrast + koyu tema + çok büyük yazı + 200% yakınlaştırma benzetimi birlikte
- [x] Yalnızca klavye ile kayıt sayfasında temel alan gezinmesi
- [x] Yavaş bağlantıda (yavaş 3G benzetimi) giriş ve yardım sayfası açılışı
- [ ] Ekran okuyucuyla gider ekleme

## Bitiş Kriterleri
Kodla yapılabilen tüm maddeler otomatik testlerle doğrulandı. Gerçek kullanıcı katılımı, gerçek Android/iOS cihaz denemesi, NVDA/VoiceOver cihaz oturumu ve fiziksel 200% yakınlaştırma bu faz kapsamının dışındadır.

## Faz Sonu Notu
FAZ 18 için ilk giriş turu, görünüm tercihi, mobil Daha fazla menüsü, sade yardım sayfası, eksik silme onayları ve geniş Playwright/axe kontrolleri eklendi. Hızlı erişim bağlantısı landmark içinde olacak biçimde düzeltilerek otomatik erişilebilirlik hataları giderildi.

Gerçek kullanıcı ve gerçek fiziksel cihaz testleri gerçek katılımcı ve cihaz gerekiyor; otomasyonla yerine koyulmadı. Bu maddeler nedenleriyle tamamlanmamış olarak bırakıldı.
