# Faz 5 — Şifre Sıfırlama, 2 Adımlı Doğrulama, Profil ve KVKK

**Modül:** 1. Kullanıcı ve hesap yönetimi • **Önceki faz:** Faz 4 • **Tahmini süre:** 2 gün
**Bu sohbette yalnızca bu dosyayı ve `AGENTS.md` dosyasını oku.**

## Amaç
Hesap yönetimini tamamlamak: şifre sıfırlama, isteğe bağlı 2 adımlı doğrulama (TOTP), profil ve ayarlar, veri dışa aktarma ve hesap silme (KVKK).

## TODO
- [x] "Şifremi unuttum": e-posta ile tek kullanımlık, 30 dk geçerli sıfırlama bağlantısı (token yalnızca özet olarak saklanır)
- [x] Sıfırlama isteği her zaman aynı yanıtı verir ("E-posta kayıtlıysa bağlantı gönderdik") — hesap var/yok sızdırılmaz
- [x] Şifre sıfırlanınca/değişince tüm oturumlar kapatılır; kullanıcıya bilgilendirme e-postası
- [x] E-posta gönderimi (Nodemailer/SMTP); geliştirmede yerel posta yakalayıcı (ör. Mailpit)
- [x] Şifre değiştirme (mevcut şifre ister)
- [x] 2 adımlı doğrulama (TOTP): QR kodu + elle giriş anahtarı, 8 yedek kod (özetlenmiş), açma/kapatma
- [x] Giriş akışına 2. adım ekle (hız sınırlı)
- [x] Profil sayfası: ad, e-posta, para birimi (TRY), bildirim tercihleri
- [x] **Erişilebilirlik ayarları** sayfası: yazı boyutu, yüksek kontrast, tema (Faz 2'deki mekanizmaya bağlı, hesapla eşitlenir)
- [x] "Verilerimi indir" (JSON/CSV) — yalnızca kendi verisi
- [x] "Hesabımı sil": yeniden şifre doğrulama + açık onay + tüm verinin silinmesi
- [x] Aydınlatma metni ve gizlilik sayfaları (sade Türkçe)
- [x] `AuditLog`: şifre değişimi, 2FA aç/kapat, hesap silme (içerik yazmadan)
- [x] Testler: sıfırlama akışı, süresi dolan/kullanılmış token, 2FA, silme

## Teknik notlar
- TOTP gizli anahtarı veritabanında şifrelenmiş saklanır (anahtar `.env`'de, `TOTP_ENC_KEY`).
- E-posta içeriği sade ve büyük puntolu; "Bu işlemi siz yapmadıysanız…" uyarısı içerir.

## 4 İlke Kontrolü
- [x] **Güvenlik:** Token'lar tek kullanımlık ve özetli; sıfırlama hız sınırlı; 2FA sırrı şifreli; yedek kodlar özetli; silme işlemi şifre ister; bilgi sızdırma yok.
- [x] **Performans ve Hız:** E-posta gönderimi isteği bloklamıyor (arka plan); veri dışa aktarma büyük verilerde akış (stream) ile çalışıyor.
- [x] **UX:** 2FA isteğe bağlı ve adım adım anlatımlı (yaşlı kullanıcıya zorla dayatılmaz); sıfırlama e-postası kısa ve net; silme öncesi ne olacağı açıkça yazıyor.
- [x] **Front-End Tasarım:** QR kodu yeterince büyük ve kontrastlı; ayarlar sayfası gruplanmış ve sade; mobilde tüm formlar rahat kullanılıyor.

## Uç Durum Testleri
- [x] Süresi dolmuş / iki kez kullanılan sıfırlama bağlantısı reddediliyor
- [x] Kayıtlı olmayan e-postayla "unuttum" isteği aynı yanıtı veriyor
- [x] Yanlış 2FA kodu 5 kez girilince geçici bekleme uygulanıyor
- [x] Yedek kod yalnızca bir kez çalışıyor
- [x] Hesap silindikten sonra eski oturum çerezi işe yaramıyor, veriler DB'de kalmıyor

## Bitiş Kriterleri
Hesap yönetimi uçtan uca çalışıyor; KVKK işlevleri (indirme/silme) doğrulandı; komut seti hatasız.

## Faz Sonu Notu
## Faz Sonu Notu

Faz 5 tamamlandı.

- `npm run lint`: geçti
- `npm run typecheck`: geçti
- `npm run test`: 8 dosya, 29 test geçti
- `npm run build`: geçti
- Playwright Faz 5 testleri: 2 test geçti (sıfırlama/JSON-CSV/silme ve TOTP/yedek kod/hız sınırı)
- Yerel PostgreSQL ve Mailpit servisleri doğrulama sırasında çalıştırıldı.
- Hesap silme kaydına IP adresi eklenerek denetim izi güvenli ve içeriksiz biçimde tamamlandı.
