# Faz 4 — Kayıt, Giriş ve Güvenli Oturum

**Modül:** 1. Kullanıcı ve hesap yönetimi • **Önceki faz:** Faz 3 • **Tahmini süre:** 2 gün
**Bu sohbette yalnızca bu dosyayı ve `AGENTS.md` dosyasını oku.**

## Amaç
Güvenli kayıt, giriş, çıkış ve oturum yönetimini kurmak; korumalı sayfaların yalnızca giriş yapmış kullanıcıya açık olmasını sağlamak.

## TODO
- [x] Kayıt sayfası: ad, e-posta, şifre; aydınlatma metni + açık rıza onay kutusu (KVKK)
- [x] Şifre kuralı: en az 10 karakter, yaygın şifre listesi kontrolü; şifre gücü göstergesi (sade dil)
- [x] Şifreyi `argon2id` ile özetle (`@node-rs/argon2`)
- [x] Giriş sayfası; "E-posta veya şifre hatalı" genel hata mesajı
- [x] Oturum: 256 bit rastgele token, DB'de SHA-256 özeti; çerez `HttpOnly; Secure; SameSite=Lax`
- [x] Süre: 30 dk hareketsizlik / 7 gün mutlak; hareketsizlik bitmeden önce sade uyarı penceresi
- [x] Çıkış (bu cihaz) ve "tüm cihazlardan çıkış"
- [x] `requireUser()` yardımcısı; `src/proxy` (middleware) ile korumalı rota yönlendirmesi
- [x] Hız sınırlama: giriş 5 deneme / 15 dk (e-posta + IP), kayıt için ayrı sınır
- [x] Zamanlama saldırısına karşı: kullanıcı yoksa da sahte özet karşılaştırması yap
- [x] `AuditLog`: giriş başarılı/başarısız, çıkış kayıtları (şifre/token yazma)
- [x] Güvenlik başlıkları ve CSRF (Origin) kontrolü bu fazın eylemleri için doğrulanır
- [x] Testler: kayıt, giriş, çıkış, yetkisiz erişim, hız sınırı (Vitest + Playwright)

## Teknik notlar
- Kullanıcı e-postası küçük harfe çevrilip kırpılır; benzersiz indeks.
- Oturum çerezi adı `__Host-` önekiyle (HTTPS'te) kullanılır.
- Şifreyi hiçbir yerde log'lama; hata nesnelerinden de ayıkla.

## 4 İlke Kontrolü
- [x] **Güvenlik:** argon2id; oturum token'ı yalnızca özet olarak saklanıyor; çerez bayrakları doğru; hız sınırı çalışıyor; kullanıcı var/yok bilgisi sızmıyor; IDOR yok (`requireUser`).
- [x] **Performans ve Hız:** Giriş sayfası hafif (≈ ek JS yok); argon2 maliyeti makul ayarlı (≈ 200-500 ms); oturum doğrulaması tek oturum sorgusuyla başlıyor ve yenileniyor.
- [x] **UX:** Şifre göster/gizle düğmesi; tarayıcı şifre yöneticisiyle uyumlu `autocomplete`; hatalar alanın altında ve çözüm söylüyor; hata olunca yazılanlar silinmiyor; oturum uyarısı yazılan veriyi kaybettirmiyor.
- [x] **Front-End Tasarım:** Form sade, geniş alanlar, görünür etiketler; mobilde klavye açılınca düzen bozulmuyor; odak sırası mantıklı.

## Uç Durum Testleri
- [x] Aynı e-posta ile ikinci kayıt reddediliyor (büyük/küçük harf farkı dâhil)
- [x] 6. hatalı girişte hız sınırı devreye giriyor ve kullanıcıya sade mesaj gösteriliyor
- [x] Çerezi silince/bozunca kullanıcı girişe yönleniyor
- [x] Süresi dolan oturum kullanılamıyor; çıkış sonrası geri tuşu korumalı sayfayı göstermiyor
- [x] Çok uzun (10.000 karakter) şifre/e-posta girişi sunucuyu yormuyor (uzunluk sınırı)

## Bitiş Kriterleri
- [x] Kayıt → giriş → korumalı sayfa → çıkış akışı hatasız; güvenlik testleri geçiyor; komut seti hatasız.

## Faz Sonu Notu
**Faz Sonu Notu**

- Tamamlanan kapsam: kayıt/giriş/çıkış, tüm cihazlardan çıkış, argon2id, oturum özeti ve süreleri, hız sınırı, sahte şifre özeti, AuditLog, Origin kontrolü, güvenlik başlıkları, proxy koruması ve oturum uyarısı tamamlandı.
- `npm run lint`: başarılı.
- `npm run typecheck`: başarılı.
- `npm run test`: 5 test dosyası ve 15 test başarılı.
- `npm run build`: başarılı.
- FAZ 4 Playwright kontrolleri: 6 test başarılı. Kayıt, e-posta normalizasyonu, giriş, çıkış, hatalı giriş hız sınırı, korumalı rota, kayıt formu erişilebilirliği ve mobil düzen, ayrıca güvenlik başlıkları doğrulandı.
- Veritabanı gerektiren Playwright akışları yerel `.env` veritabanı bağlantısı ile çalıştırıldı. Tam Playwright paketi bu doğrulamaya dahil edilmedi.
