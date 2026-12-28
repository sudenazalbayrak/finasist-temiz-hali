# Faz 9 — Borç ve Taksit Yönetimi

**Modül:** 5. Borç ve taksit yönetimi • **Önceki faz:** Faz 8 • **Tahmini süre:** 2-3 gün
**Bu sohbette yalnızca bu dosyayı ve `AGENTS.md` dosyasını oku.**

## Amaç
Kullanıcının tüm borç ve taksitlerini tek yerden görmesi, ödemeleri işaretlemesi ve toplam borç yükünü takip etmesi.

## TODO
- [x] Borç türleri: kredi kartı, tüketici kredisi, taksitli alışveriş, kişisel borç, diğer
- [x] Borç ekle/düzenle/sil: ad, alacaklı (isteğe bağlı), toplam tutar, taksit sayısı, aylık taksit tutarı, ilk vade tarihi, faiz (isteğe bağlı), not
- [x] Taksit planını otomatik oluştur (her taksit için vade tarihi ve tutar; kuruş yuvarlama farkı son taksitte kapatılır)
- [x] Taksiti **"Ödendi"** olarak işaretle; isteğe bağlı olarak otomatik gider işlemi oluştur (kategori: Borç/Taksit)
- [x] Borç listesi: kalan tutar, kalan taksit sayısı, bir sonraki vade, ilerleme çubuğu
- [x] Özet kartı: toplam kalan borç, bu ay ödenecek toplam, bu ay ödenen
- [x] Geciken taksitler ayrı ve belirgin gösterilir ("2 gün gecikti")
- [x] Borç kapatma (erken ödeme) ve borç yapılandırma notu
- [x] Gelir/borç oranı göstergesi (aylık taksitler / aylık gelir)
- [x] Testler: taksit planı hesabı (yuvarlama), ödeme işaretleme, geciken taksit, silme

## Teknik notlar
- Taksit tutarı toplamı = borç toplamı olmalı (kuruş bazında kontrol).
- Faiz hesabı **bilgilendirme amaçlı**dır; kesin banka hesabı gibi sunulmaz ("tahmini").
- Ödendi işareti geri alınabilir.

## 4 İlke Kontrolü
- [x] **Güvenlik:** Tüm borç/taksit sorguları `userId` ile; kart numarası, IBAN, CVV gibi hassas alanlar **hiç istenmez/saklanmaz**; Zod ile tutar/taksit sınırları.
- [x] **Performans ve Hız:** Borç listesi ve özet tek sorguda (taksitler gruplanarak); `(userId, dueDate)` indeksi kullanılıyor; yüzlerce taksitte hızlı.
- [x] **UX:** "Taksit nasıl ekleyeceğim?" için adım adım sade form; "Ödendi" tek dokunuş ve geri alınabilir; gecikme dili sakin ve yardımcı (korkutucu değil).
- [x] **Front-End Tasarım:** İlerleme çubukları yüzde yazısıyla; gecikme durumu renk + ikon + yazı; borç kartları mobilde okunaklı; tutarlar tabular rakamlı.

## Uç Durum Testleri
- [x] 1000 ₺ / 3 taksit (333,33 + 333,33 + 333,34) yuvarlama
- [x] 1 taksitli ve 120 taksitli borç
- [x] Vadesi geçmiş ilk taksit; ay sonu vadeli (31'i) borç
- [x] Ödendi işaretini geri alma; tüm taksitler ödenince borcun "Kapandı" olması
- [x] Başka kullanıcının borç ID'sine erişme denemesi

## Bitiş Kriterleri
Borç ve taksit akışı uçtan uca çalışıyor; hesaplar doğru; güvenlik testleri geçiyor; komut seti hatasız.

## Faz Sonu Notu
Faz 9 tamamlandı. Borç türleri, borç ekleme/düzenleme/silme, kuruş bazlı taksit planı, ödeme işareti ve geri alma, isteğe bağlı Borç/Taksit gider kaydı, kalan borç ve aylık özetler, gecikme durumu, erken ödeme kapatma ve yapılandırma notu `/borclar` ekranında uçtan uca uygulandı. Kuruş toplamı taksitleri son taksitte kapatıyor; ay sonu vadeleri kısa aylarda günün sonuna uyarlanıyor.

Doğrulama: Prisma şema migrasyonu, `npm run lint`, `npm run typecheck`, `npm run test` (14 dosya / 50 test) ve `npm run build` hatasız geçti. Yerel `next dev` sunucusunda `/borclar` rotası oturum olmadığında beklenen `/giris?next=%2Fborclar` yönlendirmesini verdi.
