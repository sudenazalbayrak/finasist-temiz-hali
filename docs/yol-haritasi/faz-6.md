# Faz 6 — Kategoriler ve Gelir-Gider Kaydı

**Modül:** 2. Gelir-gider ve işlem yönetimi • **Önceki faz:** Faz 5 • **Tahmini süre:** 2 gün
**Bu sohbette yalnızca bu dosyayı ve `AGENTS.md` dosyasını oku.**

## Amaç
Kullanıcının gelir ve giderlerini çok az adımla ekleyebilmesi, düzenleyebilmesi, silebilmesi ve kategorilerini yönetebilmesi.

## TODO
- [x] Kategori yönetimi: listele, ekle, düzenle, gizle/sil (varsayılanlar korunur; kullanılan kategori silinirse işlemleri "Diğer"e taşıma seçeneği)
- [x] Her kategoride ad + renk + ikon
- [x] **Hızlı ekle** akışı: büyük "+ Ekle" düğmesi → Gelir/Gider seç → tutar → kategori → Kaydet (en çok 3 dokunuş)
- [x] İşlem formu: tutar (`CurrencyInput`), tür, kategori, tarih (varsayılan bugün), açıklama (isteğe bağlı), not
- [x] İşlem düzenleme ve silme (silmede onay + 10 sn "Geri al")
- [x] Sunucu eylemleri (Server Actions): Zod doğrulama, `requireUser`, `userId` filtresi
- [x] Başarı geri bildirimi: "Gider kaydedildi: 250,00 ₺ Market"
- [x] İyimser (optimistic) güncelleme
- [x] Gelecek tarihli işlem uyarısı ("Bu tarih ileride, yine de kaydedelim mi?")
- [x] Testler: ekleme/düzenleme/silme, doğrulama hataları, başka kullanıcının kaydına erişememe

## Teknik notlar
- Tutar kuruş tamsayısı; üst sınır (ör. 999.999.999,99 ₺) ve en az 0,01 ₺.
- Silme "yumuşak silme" (soft delete) olabilir; geri alma için 10 sn pencere.

## 4 İlke Kontrolü
- [x] **Güvenlik:** Başka kullanıcının işlem/kategori ID'si ile erişim reddediliyor; tüm alanlar Zod ile sınırlı; açıklama metni React tarafından kaçışlanarak gösteriliyor (XSS yok).
- [x] **Performans ve Hız:** Kaydetme iyimser ve hızlı; kategori listesi sunucu bileşeninde tek sorguda yükleniyor; form bileşeni odaklı.
- [x] **UX:** En çok 3 dokunuşta ekleme; tutar alanında sayısal klavye; hata mesajları çözüm söylüyor; silme geri alınabiliyor; yazılan veri hata olunca korunuyor.
- [x] **Front-End Tasarım:** Gelir/gider farkı renk + işaret + ikon ile; büyük, belirgin düğmeler; 360 px'te form tek sütun ve rahat.

## Uç Durum Testleri
- [x] Tutar boş / 0 / negatif / harf / çok büyük / virgül-nokta karışık (`1.250,5`) girişleri
- [x] Çok uzun açıklama (1.000 karakter) ve emoji/özel karakter
- [x] Aynı formu iki kez hızlı gönderme (çift kayıt oluşmamalı)
- [x] Başka kullanıcının işlem ID'sini eylem üzerinden erişmeyi dene

## Bitiş Kriterleri
Gelir/gider ekle-düzenle-sil akışı çalışıyor; kategori yönetimi çalışıyor; güvenlik testleri geçiyor; komut seti hatasız.

## Faz Sonu Notu
FAZ 6 tamamlandı. `/islemler` altında kategori yönetimi, hızlı gelir/gider kaydı, düzenleme, yumuşak silme ve 10 saniyelik geri alma akışı uygulandı. Prisma göçüyle kategori gizleme, işlem silme tarihi, işlem notu ve çift kayıt önleme anahtarı eklendi. Zod doğrulama, kullanıcı filtreleri, kuruş tamsayı sınırları ve gecikmeli tarih onayı devreye alındı. FAZ 6 komutları geçiyor; yerel sunucu `/islemler` rotasını kimliksiz kullanıcı için girişe yönlendiriyor.
