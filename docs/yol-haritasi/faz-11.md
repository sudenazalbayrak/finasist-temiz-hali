# Faz 11 — Bütçe Limitleri ve Tasarruf Hedefleri

**Modül:** 4. Akıllı bütçe ve tasarruf yönetimi • **Önceki faz:** Faz 10 • **Tahmini süre:** 2 gün
**Bu sohbette yalnızca bu dosyayı ve `AGENTS.md` dosyasını oku.**

## Amaç
Kullanıcının kategori bazlı aylık bütçe limiti koyabilmesi, limit yaklaşınca uyarılması ve tasarruf hedeflerini (ör. "Tatil için 30.000 ₺") takip edebilmesi.

## TODO
- [x] Aylık toplam bütçe ve kategori bazlı limit tanımlama
- [x] "Önerilen bütçe" taslağı: son 3 ayın ortalamasından kural tabanlı öneri (YZ gerekmez), kullanıcı değiştirebilir
- [x] Bütçe durum ekranı: her kategori için harcanan / limit, kalan tutar, ilerleme çubuğu
- [x] Eşikler: %80'de "dikkat", %100'de "limit doldu" uyarısı (uygulama içi bildirim; Faz 10 altyapısı)
- [x] Ay sonu projeksiyonu (basit): "Bu hızla ay sonunda yaklaşık X ₺ harcamış olacaksınız"
- [x] Tasarruf hedefi: ad, hedef tutar, hedef tarih, mevcut birikim
- [x] Hedefe para ekle/çıkar (tasarruf işlemi); ilerleme yüzdesi ve "ayda ne kadar ayırmalısınız" hesabı
- [x] Hedef tamamlanınca kutlama mesajı (sade, abartısız)
- [x] Bütçe ve hedefleri ana sayfa özetine bağla
- [x] Testler: limit hesabı, eşik uyarıları, hedef hesapları, ay geçişinde bütçenin sıfırlanması

## Teknik notlar
- Bütçe aylık tekrar eder; ay değişince harcama sıfırlanır, limit korunur.
- Aylık ayırma hesabı: `kalan tutar / kalan ay sayısı` (yukarı yuvarla, kuruş tamsayı).
- Uyarılar aynı eşik için bir kez üretilir (idempotent).

## 4 İlke Kontrolü
- [x] **Güvenlik:** Bütçe/hedef sorguları `userId` ile; tutar sınırları Zod ile; uyarı bildirimi yalnızca sahibine.
- [x] **Performans ve Hız:** Harcanan tutarlar tek `GROUP BY` sorgusuyla; durum ekranı önbellekte, işlem değişince geçersiz; ağır hesap istemcide değil sunucuda.
- [x] **UX:** Bütçe koymak 2 adım ("Kategori seç → Limit yaz"); uyarılar korkutmadan yönlendirir ("Market bütçenizin %85'indesiniz, ayın 9 günü kaldı"); hedef ilerlemesi anlaşılır.
- [x] **Front-End Tasarım:** İlerleme çubuğu yüzde yazısı + renk + ikon ile durum bildirir (yeşil/sarı/kırmızı tek başına değil); kartlar mobilde okunaklı; hedefler için net hiyerarşi.

## Uç Durum Testleri
- [x] Limit 0 / çok küçük / harcama limiti aşmış (yüzde > 100 gösterimi taşmıyor)
- [x] Ayın 1'inde (hiç harcama yok) ve 31'inde projeksiyon
- [x] Hedef tarihi geçmiş veya bugün olan hedef
- [x] Hedef tutarından fazla birikim eklenmesi
- [x] Bütçesi olmayan kategori ("Bütçe belirlenmedi")

## Bitiş Kriterleri
Bütçe ve tasarruf hedefleri uçtan uca çalışıyor; uyarılar doğru zamanda ve tek sefer; komut seti hatasız.

## Faz Sonu Notu
Faz 11 tamamlandı. Aylık toplam ve kategori bütçeleri, son 3 aylık öneri, eşik bildirimleri, ay sonu projeksiyonu, tasarruf hedefleri, para ekleme/çıkarma, ana sayfa özeti ve mobil durum kartları eklendi. Birim testleri, lint, typecheck ve production build başarılı geçti; `/butce` rotası kimlik doğrulama kontrolüyle yerelde çalıştı.
