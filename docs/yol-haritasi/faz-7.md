# Faz 7 — İşlem Listesi, Arama, Filtre ve Tekrarlayan İşlemler

**Modül:** 2. Gelir-gider ve işlem yönetimi • **Önceki faz:** Faz 6 • **Tahmini süre:** 2 gün
**Bu sohbette yalnızca bu dosyayı ve `AGENTS.md` dosyasını oku.**

## Amaç
İşlemleri hızlı ve anlaşılır biçimde listelemek, aramak, filtrelemek; kira, maaş, fatura gibi düzenli işlemleri otomatik kaydetmek.

## TODO
- [x] İşlem listesi: tarihe göre gruplu (Bugün, Dün, Bu hafta…), her satırda kategori ikonu + açıklama + tutar (işaretli)
- [x] İmleç tabanlı sayfalama (50 kayıt) ve "Daha fazla göster" düğmesi
- [x] Filtreler: tarih aralığı (Bugün/Bu hafta/Bu ay/Bu yıl/Özel), tür, kategori, tutar aralığı
- [x] Arama: açıklama içinde (büyük/küçük harf ve Türkçe karakter duyarsız)
- [x] Filtre durumu adres çubuğunda (paylaşılabilir/geri tuşuyla uyumlu)
- [x] Seçilen filtrelerin altında toplam gelir / toplam gider / fark özeti
- [x] Tekrarlayan işlem kuralı: günlük/haftalık/aylık/yıllık, başlangıç ve isteğe bağlı bitiş tarihi
- [x] Tekrarlayan işlemleri oluşturan güvenli görev: yinelenmeyen (idempotent) üretim — aynı gün iki kez çalışsa çift kayıt yok
- [x] Tekrarlayan kuralları listele/duraklat/sil ekranı
- [x] Testler: filtre kombinasyonları, arama, sayfalama, yinelenen üretim

## Teknik notlar
- Türkçe aramada `İ/ı` sorununa dikkat (PostgreSQL `ILIKE` ve normalizasyon); gerekirse `unaccent`/`pg_trgm` indeksi.
- Toplamlar SQL `SUM` ile hesaplanır, sayfadaki kayıtlarla değil tüm filtre sonucuyla.
- Aylık tekrarda ayın 29-31'i için son güne düşme kuralı.

## 4 İlke Kontrolü
- [x] **Güvenlik:** Filtre/arama parametreleri Zod ile doğrulanıyor; arama ifadesi parametreli ORM sorgusuyla geçiyor; tekrar eden görev uç noktası gizli anahtar ile korunuyor; kullanıcıya ait sorgular `userId` ile sınırlandırılıyor.
- [x] **Performans ve Hız:** Liste sorgusu tarih/tür/kategori indekslerini kullanıyor; imleç tabanlı sayfalama 50 kayıtla çalışıyor; toplamlar filtreli SQL agregasyonu ile hesaplanıyor.
- [x] **UX:** Filtreler açılır panelde tutuluyor; boş durumlar yönlendirici metinle gösteriliyor; yaygın dönemler tek seçimle uygulanıyor; arama kutusu görünür etiketli.
- [x] **Front-End Tasarım:** Mobilde kart düzeni, masaüstünde satır düzeni kullanılıyor; tutarlar sağa hizalı ve tabular rakamlarla gösteriliyor; tarihler belirgin gruplarla ayrılıyor.

## Uç Durum Testleri
- [x] Hiç işlemi olmayan kullanıcı için boş durum
- [x] Ay sonu (31 Ocak → Şubat) aylık tekrar
- [x] Görev iki kez tetiklenince çift işlem oluşmuyor
- [x] "İ", "ı", "ş", "ğ" içeren aramalar doğru sonuç veriyor
- [x] Tarih aralığı ters girilince (bitiş < başlangıç) anlaşılır mesaj

## Bitiş Kriterleri
Liste, arama, filtre ve tekrarlayan işlemler hatasız çalışıyor; 10.000 kayıtta hız hedefi sağlanıyor; komut seti hatasız.

## Faz Sonu Notu
## Faz Sonu Notu
Faz 7 tamamlandı. İşlem listesi tarihe göre gruplandı, 50 kayıtlık imleç sayfalaması ve paylaşılabilir filtre URL durumu eklenildi. Arama ve tüm filtreler Zod doğrulamasıyla sunucu sorgusuna bağlandı; gelir/gider/fark özeti SQL agregasyonuyla alınıyor. Günlük, haftalık, aylık ve yıllık tekrarlayan kurallar, duraklatma/silme ve ay sonu düşme kuralı ile uygulandı. Üretim uç noktası gizli anahtar ile korunuyor ve `idempotencyKey` sayesinde çift kayıt oluşmuyor.
