# Faz 14 — Finansal Tahmin ve Risk Analizi

**Modül:** 6. Finansal tahmin ve risk analizi • **Önceki faz:** Faz 13 • **Tahmini süre:** 2-3 gün
**Bu sohbette yalnızca bu dosyayı ve `AGENTS.md` dosyasını oku.**

## Amaç
Geçmiş verilere ve bilinen gelecek ödemelere dayanarak gelecek ay gelir/gider tahmini yapmak, nakit akışı risklerini önceden bildirmek.

## TODO
- [x] Gider tahmini: kategori bazlı hareketli ortalama (son 3-6 ay) + bilinen kesin giderler (taksit, kira, tekrarlayan fatura) ayrı hesaplanır
- [x] Gelir tahmini: düzenli gelirler (tekrarlayan maaş) + düzensiz gelirin ortalaması
- [x] "Ay sonu tahmini bakiye": bugünkü durum + tahmini gelir − tahmini gider − yaklaşan ödemeler
- [x] **Tahmin aralığı** göster (en iyi / olası / en kötü durum); tek bir kesin sayı verilmez
- [x] Risk göstergeleri (kural tabanlı, açıklanabilir):
  - Borç yükü oranı = aylık taksitler / aylık gelir (eşikler: < %30 düşük, %30-50 orta, > %50 yüksek)
  - Ay sonunu getirememe riski (tahmini bakiye < 0)
  - Acil durum fonu yeterliliği (birikim / aylık gider → kaç ay)
  - Yaklaşan yoğun ödeme haftası uyarısı
- [x] Risk seviyeleri: Düşük / Orta / Yüksek; her biri **nedeniyle** birlikte gösterilir ("Çünkü bu ay 3 taksit ve kira aynı hafta")
- [x] Yeterli veri yoksa (örn. < 2 ay) tahmin yerine "Daha fazla veri gerekli" mesajı
- [x] YZ yalnızca hesaplanmış rakamları sade dille **yorumlar**; tahmini YZ üretmez
- [x] Risk uyarısı bildirimi (Faz 10 altyapısı; haftada en çok 1)
- [x] Testler: tahmin hesapları (bilinen veriyle), eşik sınırları, veri yetersizliği

## Teknik notlar
- Tahmin **bilgilendirme amaçlıdır**; ekranda "Bu bir tahmindir, kesin sonuç değildir" notu bulunur.
- Hesaplar `src/server/tahmin/` altında saf (pure) fonksiyonlar olarak yazılır; kolay test edilir.
- Mevsimsel harcama (Ramazan, tatil) basit düzeltme: önceki yılın aynı ayı varsa ağırlıklandır.

## 4 İlke Kontrolü
- [x] **Güvenlik:** Hesaplar yalnızca kullanıcının verisiyle; YZ'ye yalnızca toplulaştırılmış rakamlar; uyarılar yalnızca sahibine; kesin/garanti dili yok.
- [x] **Performans ve Hız:** Tahmin ağır hesabı SQL toplamları + hafif kodla; sonuç önbellekte (işlem değişince geçersiz); sayfa iskeletle anında açılıyor.
- [x] **UX:** Risk seviyesi tek bakışta anlaşılır ve nedeni açık; korkutucu dil yok, "ne yapabilirsiniz" önerisi var; belirsizlik ("tahmin") açıkça belirtilir.
- [x] **Front-End Tasarım:** Risk göstergesi renk + ikon + yazı ile; tahmin aralığı basit bir çubuk/çizgi ve tablo alternatifiyle; mobilde okunaklı.

## Uç Durum Testleri
- [x] Geliri hiç olmayan kullanıcı (sıfıra bölme yok)
- [x] Yeni kullanıcı (az veri) ve çok eski kullanıcı (yıllar)
- [x] Tek seferlik çok büyük gider (ortalamayı bozmaması için kırpılmış ortalama)
- [x] Negatif tahmini bakiye ve tam sıfır
- [x] Eşik sınırında (tam %30, tam %50) borç yükü oranı

## Bitiş Kriterleri
Tahmin ve risk ekranı çalışıyor; hesaplar testlerle doğrulanmış; belirsizlik açıkça gösteriliyor; komut seti hatasız.

## Faz Sonu Notu
**Faz 14 uygulandı:** Geçmiş işlem verilerinden gelir/gider tahmini, tahmin aralığı, ay sonu bakiyesi, borç yükü, acil durum fonu, yoğun ödeme haftası ve veri yetersizliği durumu eklendi. Tahminler kullanıcı verisiyle hesaplandı; YZ tahmin üretmez, yalnızca hesaplanan rakamları açıklayabilir.
