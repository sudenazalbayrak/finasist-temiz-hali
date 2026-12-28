# Faz 8 — Günlük / Haftalık / Aylık / Yıllık Özetler ve Ana Sayfa

**Modül:** 2. Gelir-gider + 7. Raporlama (temel) • **Önceki faz:** Faz 7 • **Tahmini süre:** 2 gün
**Bu sohbette yalnızca bu dosyayı ve `AGENTS.md` dosyasını oku.**

## Amaç
Kullanıcının "nelere ne kadar harcadım?" sorusunu günlük, haftalık, aylık ve yıllık olarak, bölüm (kategori) bölüm görmesi; açılış ekranının (Özet) kurulması.

## TODO
- [x] Dönem seçici: Günlük / Haftalık / Aylık / Yıllık sekmeleri + önceki/sonraki dönem düğmeleri
- [x] Seçilen dönem için: toplam gelir, toplam gider, kalan (net), tasarruf oranı
- [x] **Kategori bazlı harcama listesi:** her kategori için tutar, yüzde, işlem sayısı; en çok harcananlar üstte
- [x] Bir kategoriye dokununca o kategorinin işlemlerine (filtreli liste) gitme
- [x] Önceki dönemle karşılaştırma ("Geçen aya göre %12 daha fazla")
- [x] Ana sayfa (Özet): bu ayın durumu, en çok harcanan 3 kategori, yaklaşan ödemeler için yer tutucu, son işlemler, "+ Ekle" düğmesi
- [x] Haftanın başlangıcı Pazartesi; dönem sınırları `Europe/Istanbul` saat dilimine göre
- [x] Toplama sorguları SQL `GROUP BY` ile; sonuçlar kullanıcı bazında önbellekte, işlem değişince geçersiz kılınır
- [x] Basit, erişilebilir ilk görsel: kategori dağılımı için yatay çubuklar (kütüphanesiz, CSS ile) + tablo
- [x] Testler: dönem sınırları (gün/hafta/ay/yıl), saat dilimi, boş dönem, önceki dönem karşılaştırması

## Teknik notlar
- Tarihleri dönem aralığına çevirirken saat dilimi dönüşümü merkezi bir yardımcıda (`src/lib/donem.ts`) yapılır; başka yerde elle hesaplama yok.
- Karşılaştırmada önceki dönem sıfırsa "yüzde" yerine "Yeni" yaz (sıfıra bölme yok).

## 4 İlke Kontrolü
- [x] **Güvenlik:** Dönem parametreleri doğrulanıyor; önbellek anahtarı `userId` içeriyor (başka kullanıcının özeti sızmıyor); sorgular `userId` ile sınırlı.
- [x] **Performans ve Hız:** Özet az sorguyla hesaplanıyor; önbellek + etiketle geçersiz kılma; ana sayfa iskelet ekranı ve hızlı sunucu bileşeni ile sunuluyor.
- [x] **UX:** Dönem değiştirme tek dokunuş; yüzdeler ve tutarlar sade biçimde; önceki/sonraki dönem düğmeleri büyük ve etiketli.
- [x] **Front-End Tasarım:** Özet kartları okunaklı büyük rakamlarla; gelir/gider renk ile ayrılmış; çubuklar tablosal alternatifle ve mobil tek sütun düzeniyle sunuluyor.

## Uç Durum Testleri
- [x] Yıl sonu/yıl başı geçişi, artık yıl (29 Şubat), hafta yılı geçişi
- [x] 23:30'da girilen işlem doğru güne düşüyor (UTC ↔ İstanbul)
- [x] Hiç gideri olmayan dönem (yüzde hesapları bozulmuyor)
- [x] Tek kategoride %100 harcama; 20+ kategori (liste taşmıyor)

## Bitiş Kriterleri
Dört dönem görünümü doğru hesaplıyor; ana sayfa çalışıyor; hız hedefi sağlanıyor; komut seti hatasız.

## Faz Sonu Notu
Faz 8 tamamlandı. `src/lib/donem.ts` altında günlük, haftalık, aylık ve yıllık dönem sınırları İstanbul saat dilimiyle merkezileştirildi. Ana sayfa; dönem sekmeleri, önceki/sonraki dönem, gelir-gider-net-tasarruf kartları, önbellekli SQL kategori dağılımı, önceki dönem karşılaştırması, yaklaşan ödeme alanı, son işlemler ve + Ekle bağlantısıyla uygulandı. Kategori satırları filtreli İşlemler sayfasına yönlendiriliyor. Kullanıcı bazlı Next cache etiketi işlem ve tekrarlayan işlem değişikliklerinde geçersiz kılınıyor.

Doğrulama: `npm run lint`, `npm run typecheck`, `npm run test` (43 test) ve `npm run build` hatasız geçti. Yerel `next dev` sunucusu hazırlandı; korumalı ana sayfa ve işlem rotaları beklenen giriş yönlendirmelerini verdi.
