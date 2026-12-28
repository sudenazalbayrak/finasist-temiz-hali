# Faz 15 — Gelire Göre Tasarruf ve Yatırım Bilgilendirmesi

**Modül:** 4. Akıllı bütçe ve tasarruf yönetimi • **Önceki faz:** Faz 14 • **Tahmini süre:** 2 gün
**Bu sohbette yalnızca bu dosyayı ve `AGENTS.md` dosyasını oku.**

## Amaç
Kullanıcının gelirine, giderine ve borç durumuna göre **genel, eğitici** tasarruf ve yatırım bilgilendirmesi sunmak. Bu bir **yatırım danışmanlığı değildir**.

## TODO
- [x] Finansal sağlık özeti (kural tabanlı): tasarruf oranı, acil durum fonu (aylık giderin kaç katı), borç yükü
- [x] Önerilen sıralama (genel eğitici çerçeve): 1) acil durum fonu, 2) yüksek faizli borçları kapatma, 3) düzenli birikim, 4) uzun vadeli değerlendirme seçeneklerinin **genel tanıtımı**
- [x] "Aylık ne kadar ayırabilirsiniz?" hesabı: gelir − zorunlu giderler − taksitler (güvenli bir pay önerilir)
- [x] Yatırım araçlarının **eğitici sözlüğü** (mevduat, altın, döviz, fon, hisse, BES vb.): ne olduğu, riski, getirinin garanti olmadığı — sade dilde, **belirli ürün/şirket önerisi olmadan**
- [x] Risk profili anketi (5 kısa soru, sade dil): temkinli / dengeli / ataklı; profile göre **genel** dağılım örnekleri ("temkinli profiller genelde …")
- [x] YZ, kullanıcının rakamlarını ve profilini sade bir anlatıma çevirir; çıktı Zod ile doğrulanır
- [x] **Zorunlu uyarı:** Her öneri ekranında ve YZ çıktısında "Bu bilgiler genel bilgilendirme amaçlıdır, yatırım danışmanlığı değildir. Yatırım kararı vermeden önce yetkili bir uzmana danışın." notu görünür
- [x] YZ çıktısı filtreleme: "garanti", "kesin kazanç", belirli hisse/kripto/ürün adı içeren çıktılar reddedilir (yedek metin gösterilir)
- [x] Borçlu kullanıcıya önce borç kapatma önerisi; riskli ürünleri öne çıkarma yok
- [x] Testler: hesaplar, profil eşleşmesi, yasak ifade filtresi, uyarı metninin her çıktıda bulunması

## Teknik notlar
- Sistem istemi: "Yatırım tavsiyesi verme; eğitici, genel bilgi ver; belirli ürün/şirket/kripto önerme; getiri vaadi verme."
- Yasal not: Türkiye'de yatırım danışmanlığı lisanslı kuruluşların işidir; uygulama bu rolü üstlenmez.
- Güncel faiz/fiyat verisi **kullanılmaz** (yanlış bilgi riski); örnekler genel ve tarihsiz olur.

## 4 İlke Kontrolü
- [x] **Güvenlik:** YZ'ye kimliksiz, toplulaştırılmış veri; yasak ifade filtresi çalışıyor; çıktı Zod doğrulamalı; uyarı metni kaldırılamıyor.
- [x] **Performans ve Hız:** Hesaplar kod ile hızlı; YZ anlatımı arka planda/önbellekte; anket tek sayfa ve hafif.
- [x] **UX:** Dil sade ve korkutmayan; anket 5 soru ve atlanabilir; "ne yapmalıyım?" yerine "seçenekler şunlar" yaklaşımı; yaşlı kullanıcı için teknik terim açıklaması.
- [x] **Front-End Tasarım:** Uyarı kutusu belirgin ve her zaman görünür; sözlük kartları okunaklı; anket büyük seçeneklerle, mobilde rahat.

## Uç Durum Testleri
- [x] Geliri olmayan / gideri geliri aşan kullanıcı (tasarruf önerisi yerine bütçe toparlama önerisi)
- [x] Yüksek borçlu kullanıcıya yatırım önerisi çıkmıyor
- [x] YZ "bu hisseyi al" benzeri çıktı üretirse filtre yakalıyor
- [x] Prompt injection ile uyarı metnini kaldırtma denemesi etkisiz
- [x] Anket yarım bırakılınca/atlanınca varsayılan "temkinli" genel bilgi

## Bitiş Kriterleri
Tasarruf/yatırım bilgilendirmesi çalışıyor; uyarı her yerde var; yasak içerik filtreleniyor; komut seti hatasız.

## Faz Sonu Notu
Faz 15 tamamlandı. Gelir-gider-borç verileriyle kural tabanlı finansal sağlık özeti, 5 soruluk risk profili, güvenli aylık ayırma hesabı, eğitici yatırım sözlüğü ve kalıcı uyarı eklenmiştir. YZ çıktıları Zod ile doğrulanmış, yasaklı garanti/ürün/kripto ifadelerine karşı filtrelenmiş ve reddedilen içerik için yedek metin kullanılmıştır. Uç durumlar ve 79 birim testi doğrulanmıştır.
