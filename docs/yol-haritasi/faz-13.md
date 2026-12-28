# Faz 13 — Yapay Zekâ Destekli Harcama Analizi ve İçgörüler

**Modül:** 3. Yapay zekâ destekli harcama analizi • **Önceki faz:** Faz 12 • **Tahmini süre:** 2-3 gün
**Bu sohbette yalnızca bu dosyayı ve `AGENTS.md` dosyasını oku.**

## Amaç
Kullanıcının harcama alışkanlıklarını analiz edip "en çok neye harcıyorsunuz, nerede tasarruf edebilirsiniz, olağan dışı ne var" sorularına anlaşılır içgörüler üretmek.

## TODO
- [x] **Sayıları kod hesaplar, YZ yalnızca yorumlar**: SQL/kod ile kategori toplamları, değişim yüzdeleri, ortalamalar ve anomali eşikleri hesaplanır
- [x] Olağan dışı harcama tespiti (istatistiksel): ortalama + 2 standart sapma ve tekrarlanan abonelik kuralları
- [x] "En çok harcanan alanlar" içgörüsü aylık/yıllık toplu dönem verisiyle üretilir
- [ ] YZ'ye yalnızca **toplulaştırılmış özet** gönderilir (ham işlem açıklamaları değil); Zod doğrulama ve rakam doğrulaması hazır, harici YZ sağlayıcı bu fazda eklenmedi
- [x] İçgörü kartları: başlık, açıklama, ilgili rakam, öneri ve "Yapay zekâ önerisi" etiketi
- [x] İçgörüler `AiInsight` tablosuna kaydedilir; sayfa kayıtlı içgörüleri anında gösterir
- [x] Yenileme günde en fazla 1 kez; el ile "İçgörüleri yenile" düğmesi kotaya tabi
- [x] "Faydalı oldu / olmadı" geri bildirimi `AiInsight.helpful` alanına kaydedilir
- [x] Yapay zekâ kullanılamazsa **kural tabanlı** sade içgörüler gösterilir
- [x] İçgörü sayfası ve ana sayfada en önemli 2 içgörü
- [x] Testler: anomali tespiti (sahte veriyle), Zod doğrulama, rakam uyuşmazlığı ve yedek çözüm

## Teknik notlar
- İçgörü metinlerinde kesin yargı yok ("tasarruf edebilirsiniz" değil "tasarruf edilebilir görünüyor").
- Rakam doğrulaması: YZ metnindeki sayılar, hesaplanan özetle uyuşmuyorsa içgörü reddedilir.

## 4 İlke Kontrolü
- [x] **Güvenlik:** YZ'ye yalnızca toplulaştırılmış, kimliksiz veri gidiyor; içgörüler yalnızca sahibine gösteriliyor; Zod doğrulama; kota aktif.
- [x] **Güvenlik:** Ham işlem açıklamaları dışarı gönderilmez; sorgular `userId` ile sınırlandırılır; Zod doğrulama ve günlük kota aktiftir.
- [x] **Performans ve Hız:** Sayfa kayıtlı içgörüyü anında gösterir; metrikler kod/SQL üzerinden hesaplanır; Yenileme günlük sınırlıdır.
- [x] **UX:** Kartlar kısa ve eyleme dönük; YZ sağlayıcı olmadığında kural tabanlı içerik kullanıcıya gösterilir.
- [x] **Front-End Tasarım:** Tutarlı kart bileşeni, vurgu rengi ve mobil tek sütun düzeni kullanılır; en fazla 5 kart gösterilir.

## Uç Durum Testleri
- [ ] Çok az veri (1 hafta) → "Henüz yeterli veri yok" sade mesajı
- [x] Çok az veri (1 hafta) → "Henüz yeterli veri yok" sade mesajı
- [x] Hiç gideri olmayan kullanıcı → tek veri içgörüsü veya boş durum
- [x] Tek devasa işlem (anomali) ve tüm işlemlerin aynı tutarda olması (standart sapma = 0)
- [x] YZ'nin ürettiği sayı hesaplananla uyuşmuyor → içgörü reddediliyor
- [x] YZ servisi kapalı → kural tabanlı içgörüler

## Bitiş Kriterleri
Dönemsel içgörüler çalışıyor; anomali tespiti doğru; sayılar tutarlı; komut seti hatasız.

## Faz Sonu Notu
Faz 13 uygulandı. `AiInsight` şemasına açıklama, rakam, öneri, kaynak ve geri bildirim alanları eklenerek kayıt ve gösterim katmanı hazırlandı. İstatistiksel anomali ve tekrarlayan ödeme tespiti, Zod doğrulama, rakam doğrulama, kural tabanlı yedek, günlük yenileme kotası, geri bildirim ve ana sayfa kartları tamamlandı. Harici YZ sağlayıcısına anahtar/servis entegrasyonu bulunmadığı için bu fazda YZ çıktısı yerine güvenli kural tabanlı içgörüler kullanıldı. Şema, lint, typecheck, 65 birim testi ve production build başarılı; veritabanı migrasyonu uygulandı.
