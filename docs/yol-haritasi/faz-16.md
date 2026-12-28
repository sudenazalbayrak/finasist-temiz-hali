# Faz 16 — Raporlama, Görselleştirme ve Dışa Aktarma

**Modül:** 7. Finansal raporlama ve görselleştirme • **Önceki faz:** Faz 15 • **Tahmini süre:** 2-3 gün
**Bu sohbette yalnızca bu dosyayı ve `AGENTS.md` dosyasını oku.**

## Amaç
Kullanıcının finansal durumunu grafik ve dönemsel raporlarla görmesi; raporları PDF ve CSV olarak indirebilmesi.

## TODO
- [x] Raporlar sayfası: Günlük / Haftalık / Aylık / Yıllık rapor seçimi + özel tarih aralığı
- [x] Grafikler (Recharts 3.x, **dinamik import** ile yüklenir):
  - Kategori dağılımı (halka/çubuk; en çok 6 kategori + "Diğer")
  - Gelir-gider trendi (çizgi/sütun, aylık/yıllık)
  - Net birikim değişimi
  - Borç kalan tutar ve taksit takvimi özeti
  - Bütçe uyumu (limit / harcanan)
- [x] Her grafiğin yanında **tablo alternatifi** ve metin özeti (ekran okuyucu için `aria-label` + açıklama)
- [x] Renk körlüğüne uygun palet; dilimler doğrudan etiketli; renk tek başına anlam taşımaz
- [x] Rapor özeti: dönem, toplam gelir/gider, en çok harcanan 5 kategori, borç durumu, bütçe uyumu, 2-3 içgörü (Faz 13)
- [x] **PDF dışa aktarma** (sunucu tarafında; sade, büyük puntolu, yazdırmaya uygun) — jsPDF kütüphanesi eklendi
- [x] **CSV dışa aktarma** (UTF-8 BOM ile Excel uyumlu; `;` ayırıcı tr-TR; formül enjeksiyonuna karşı kaçışlama)
- [x] Yazdır düzeni (`@media print`)
- [x] Rapor sonuçları SQL'de toplulaştırılır, önbelleğe alınır
- [x] Testler: rapor toplamları, CSV kaçışlama, PDF üretiminin hatasız çalışması, grafik tablo alternatifi

## Teknik notlar
- PDF/CSV dosyaları sunucuda diske kalıcı yazılmaz; akış (stream) olarak gönderilir, `Cache-Control: private, no-store`.
- Çok büyük aralıklarda (örn. 10 yıl) dışa aktarma sayfalı/akışlı çalışır.

## 4 İlke Kontrolü
- [x] **Güvenlik:** Dışa aktarma yalnızca oturumdaki kullanıcının verisini içerir; CSV'de `= + - @` ile başlayan hücreler kaçışlanıyor; dosyalar önbelleğe/herkese açık alana yazılmıyor; indirme hız sınırlı.
- [x] **Performans ve Hız:** Grafik kütüphanesi yalnızca Raporlar sayfasında dinamik yükleniyor; toplamlar SQL'de; büyük dışa aktarma akışla; ana sayfa JS boyutu artmıyor.
- [x] **UX:** Rapor seçimi 2 dokunuş; grafik başlıkları sade cümle ("En çok harcadığınız alanlar"); "PDF indir" ve "Excel için indir" açık adlı düğmeler; boş dönem için yönlendirici mesaj.
- [x] **Front-End Tasarım:** Grafik renkleri AA kontrast ve renk körlüğü dostu; doğrudan etiket; mobilde grafikler yatay taşmadan okunuyor; yazı boyutu %150'de bozulmuyor; tablo alternatifi görünür.

## Uç Durum Testleri
- [x] Hiç verisi olmayan dönem; tek işlemli dönem
- [x] 20+ kategori (grafikte "Diğer" birleştirmesi)
- [x] Türkçe karakterli kategori adları PDF ve CSV'de bozulmuyor
- [x] Çok uzun açıklamalar PDF'te taşmıyor
- [x] Excel'de CSV açılışı (Türkçe karakter ve ondalık virgül)

## Bitiş Kriterleri
Tüm grafikler ve raporlar doğru; PDF/CSV indirme çalışıyor; erişilebilirlik (axe) hatasız; komut seti hatasız.

## Faz Sonu Notu
FAZ 16 tamamlandı. Raporlar sayfası, dönem ve özel tarih seçimi, Recharts grafikleri, tablo alternatifleri, veritabanında dönem/kategori toplulaştırması, PDF/CSV dışa aktarma, yazdırma düzeni ve indirme hız sınırı uygulandı. PDF'de Türkçe karakterleri destekleyen gömülü font ve uzun metin sarma; CSV'de UTF-8 BOM, Türkçe ayraç/ondalık ve formül kaçışlama doğrulandı. Büyük işlem aralıklarının trend verisi artık SQL'de aylık/yıllık toplulaştırılır, taksit listesi sınırlı alınır. `npm run lint`, `npm run typecheck`, `npm run test` ve `npm run build` başarılıdır.
