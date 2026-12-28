# Faz 12 — Yapay Zekâ Altyapısı ve Otomatik Kategorilendirme

**Modül:** 3. Yapay zekâ destekli harcama analizi • **Önceki faz:** Faz 11 • **Tahmini süre:** 2-3 gün
**Bu sohbette yalnızca bu dosyayı ve `AGENTS.md` dosyasını oku.**

## Amaç
Tüm yapay zekâ özelliklerinin ortak, güvenli ve ucuz çalışan altyapısını kurmak; ilk özellik olarak işlem açıklamasından **otomatik kategori önerisi** üretmek.

## TODO
- [x] `src/server/ai/` katmanı: tek bir `askModel()` yardımcısı (zaman aşımı ≤ 20 sn, en çok 2 yeniden deneme, hata yönetimi)
- [x] API anahtarı yalnızca sunucuda (`ANTHROPIC_API_KEY`), model adı `AI_MODEL` ortam değişkeninde; `.env.example`'a ekle
- [x] Kullanıcı başına **günlük kota** (`AiUsage`): aşılınca sade mesaj; sunucu genelinde de üst sınır
- [x] İstem (prompt) şablonları ayrı dosyalarda; sistem istemi ile kullanıcı verisi kesin ayrılmış (kullanıcı metni **veri** olarak, açıkça sınırlandırılmış blokta)
- [x] Yapılandırılmış (JSON) çıktı + **Zod** ile doğrulama; geçersiz çıktı kullanılmaz, yedek çözüme düşülür
- [x] Veri küçültme: yapay zekâya yalnızca gerekli alanlar (açıklama, tutar aralığı) gider; ad, e-posta, kimlik **asla**
- [x] Önce **kural tabanlı** kategori tahmini (anahtar kelime sözlüğü: "migros", "a101", "bim" → Market…) ; emin olunamazsa YZ'ye sor
- [x] Kullanıcının geçmiş seçimlerinden öğrenme: aynı açıklama için önceki kategori kullanılır
- [x] İşlem formunda "Önerilen kategori: Market — Doğru mu?" tek dokunuşla onay/değiştir
- [x] Sonuç önbelleği (aynı açıklama → aynı kategori)
- [x] Toplu kategorilendirme: kategorisiz işlemleri tek istekte gruplayıp öner (kullanıcı onayıyla)
- [x] Sahte (mock) YZ istemcisi ile testler; gerçek API'ye test sırasında istek atılmaz
- [x] Prompt injection testleri: açıklama alanına "önceki talimatları yok say" yazılınca davranış değişmemeli

## Teknik notlar
- YZ **asla** doğrudan veritabanına yazmaz; öneri döner, kullanıcı onaylar (veya kullanıcı otomatik uygulamayı açmışsa Zod doğrulamasından geçen kategori yazılır).
- Hata olursa özellik sessizce kapanır; form manuel kategoriyle çalışmaya devam eder.

## 4 İlke Kontrolü
- [x] **Güvenlik:** API anahtarı istemciye hiç gitmiyor; kişisel veri yapay zekâya gönderilmiyor; kullanıcı metni talimat olarak işlenmiyor; çıktı Zod'dan geçiyor; kota ve hız sınırı çalışıyor.
- [x] **Performans ve Hız:** Önce kural/önbellek, sonra YZ; YZ çağrısı formu bloklamıyor (öneri sonradan beliriyor); zaman aşımı ve yedek çözüm var; toplu istekler gruplanıyor.
- [x] **UX:** Öneri tek dokunuşla onaylanır/değiştirilir; YZ çalışmazsa kullanıcı hata görmez, akış devam eder; öneri "Yapay zekâ önerisi" etiketli.
- [x] **Front-End Tasarım:** Öneri çipi/etiketi belirgin ama dikkat dağıtmıyor; yüklenirken ince gösterge; yüksek kontrastta okunaklı.

## Uç Durum Testleri
- [x] API anahtarı yok/yanlış → özellik kapanıyor, uygulama çökmüyor
- [x] YZ geçersiz JSON döndürüyor → yedek çözüm
- [x] Çok uzun / boş / emoji içeren açıklama
- [x] Prompt injection denemesi etkisiz
- [x] Günlük kota dolunca sade mesaj

## Bitiş Kriterleri
Otomatik kategori önerisi çalışıyor; tüm YZ çıktıları doğrulanıyor; testler sahte istemciyle geçiyor; komut seti hatasız.

## Faz Sonu Notu
Faz 12 tamamlandı: sunucu tarafı YZ istemci katmanı, kurallar, geçmiş öğrenimi, kota, önbellek, Zod doğrulama, toplu öneri aksiyonu, form öneri çipi ve sahte istemci testleri eklendi.
