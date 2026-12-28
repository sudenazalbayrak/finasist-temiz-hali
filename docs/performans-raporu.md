# Faz 19 — Performans Raporu

Önceki ölçüm/baseline verisi bulunmadığından ölçülmemiş değerler tahmin edilmemiştir. Üretim veritabanı, gerçek cihaz ve yük testi ortamı olmadan tamamlanamayacak kontroller işaretli bırakılmıştır.

| Ölçüm | Hedef | Önce | Sonra | Durum |
| --- | --- | --- | --- | --- |
| Lighthouse mobil performans | ≥ 90 | Ölçülmedi | Ölçülmedi | [ ] (Manuel test bekleniyor) |
| Lighthouse erişilebilirlik | ≥ 95 | Ölçülmedi | Ölçülmedi | [ ] (Manuel test bekleniyor) |
| Lighthouse en iyi uygulamalar | ≥ 95 | Ölçülmedi | Ölçülmedi | [ ] (Manuel test bekleniyor) |
| LCP | ≤ 2,5 sn | Ölçülmedi | Ölçülmedi | [ ] (Manuel test bekleniyor) |
| INP | ≤ 200 ms | Ölçülmedi | Ölçülmedi | [ ] (Manuel test bekleniyor) |
| CLS | ≤ 0,1 | Ölçülmedi | Ölçülmedi | [ ] (Manuel test bekleniyor) |
| İlk sayfa JS (gzip) | ≤ 170 KB/sayfa | Ölçülmedi | Build geçti; sayfa başına gzip boyutu çıktıda verilmedi | [ ] (Manuel analiz bekleniyor) |
| En ağır 10 SQL sorgusu / indeks | EXPLAIN ANALYZE ile incelendi | Ölçülmedi | Ölçülmedi | [ ] (Manuel test bekleniyor) |
| N+1 sorgu ve gereksiz render | Azaltılmış | Ölçülmedi | Ölçülmedi | [ ] (Manuel inceleme bekleniyor) |
| 50 eşzamanlı kullanıcı | Hatasız ve hızlı | Çalıştırılmadı | Çalıştırılmadı | [ ] (Manuel test bekleniyor) |
| 100.000 işlemli rapor/liste/özet | Süre ölçüldü | Çalıştırılmadı | Çalıştırılmadı | [ ] (Manuel test bekleniyor) |
| Önbellek geçersiz kılma | Bayat veri yok | Doğrulanmadı | Doğrulanmadı | [ ] (Manuel test bekleniyor) |

## Kod ve Otomatik Kontrol Notları

- Asistan API istek gövdesi 16 KiB ile sınırlıdır; büyük ve parçalı gövdeler belleğe tamamı alınmadan reddedilir.
- Bu değişiklik için otomatik bir performans kazanımı iddia edilmemiştir.
- Gerçek kullanıcı/veritabanı verisiyle önce/sonra ölçümleri tamamlanmadan performans hedefleri sağlandı kabul edilmemelidir.
- `next build` başarıyla tamamlandı; standart çıktı paket başına gzip ölçümünü içermedi.

## Otomatik Doğrulamalar

| Komut | Sonuç |
| --- | --- |
| `npm run lint` | Başarılı |
| `npm run typecheck` | Başarılı |
| `npm run test` | 102 test başarılı; gövde akış testi Node `duplex` seçeneği gereksinimi nedeniyle ilk çalıştırmada başarısız oldu. Düzeltilen dosyanın 3 testi hedefli tekrar çalıştırmada başarılı; tam paket yeniden çalıştırılmadı. |
| `npm run build` | İlk deneme `.next` dosya kilidi, ikinci deneme testteki `duplex` türü nedeniyle başarısız oldu; düzeltmeden sonra başarılı. |
| `npm run test:e2e` | 8 başarılı, 4 atlandı, başarısız test yok. |
