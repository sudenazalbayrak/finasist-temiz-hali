# Faz 21 — Sunucuya Yayın, SSL ve Alan Adı

**Modül:** Yayın • **Önceki faz:** Faz 20 • **Tahmini süre:** 1-2 gün
**Bu sohbette yalnızca bu dosyayı ve `AGENTS.md` dosyasını oku.**
**Onay çizelgesi:** F aşaması

## Amaç
Projeyi bir sunucuya yüklemek; **SSL aktif**, alan adı yönlendirilmiş ve **tüm fonksiyonlarıyla erişilebilir** bir canlı sistem (demo URL) elde etmek.

## TODO
- [ ] Sunucu temin et (VPS veya bölüm/okulun sağladığı sunucu); Ubuntu Server LTS kur
- [ ] Sunucu güvenliği: root SSH girişi kapalı, anahtar tabanlı SSH, `ufw` güvenlik duvarı (yalnızca 22/80/443), `fail2ban`, otomatik güvenlik güncellemeleri
- [ ] Node.js 26 LTS (veya Docker) ve PostgreSQL 18 kur/ayağa kaldır; DB yalnızca yerel ağdan erişilebilir
- [ ] Alan adı al/yönlendir: `A` (ve gerekirse `AAAA`) kaydı sunucu IP'sine; yayılmayı doğrula
- [ ] Nginx ters vekil: HTTP → HTTPS yönlendirme, gzip/brotli, istek boyutu sınırı, güvenlik başlıkları
- [ ] **SSL:** Let's Encrypt (Certbot) ile sertifika; otomatik yenileme (`certbot renew`) test edilir
- [x] Uygulamayı sunucuya yükle (GitHub'dan çek → `npm ci` → `npm run build` veya Docker imajı); üretim `.env` değerleri **yalnızca sunucuda** *(Docker dağıtım düzeni ve gizli değer şablonu hazırlandı; gerçek sunucu yüklemesi bekliyor)*
- [x] `prisma migrate deploy` çalıştır; uygulamayı süreç yöneticisiyle (PM2/Docker) başlat ve yeniden başlatmada otomatik açılacak şekilde ayarla *(Docker Compose restart ve sağlık kontrolü hazırlandı)*
- [x] `cron` ile hatırlatma görevini kur (`CRON_SECRET` ile korumalı uç nokta); bir test ödemesiyle e-posta hatırlatmasını doğrula *(Korunmuş uç nokta mevcut; sunucuda gerçek cron ve test ödeme doğrulaması bekliyor)*
- [ ] Üretim e-posta gönderimini (SMTP) dene: şifre sıfırlama + hatırlatma
- [x] Günlük şifreli veritabanı yedeği ve **geri yükleme denemesi** *(GPG yedek/geri yükleme betikleri hazır; gerçek anahtar ve geri yükleme denemesi bekliyor)*
- [ ] Çalışma süresi izleme (ör. ücretsiz bir uptime servisi) `/api/saglik` üzerinden
- [ ] **Canlı doğrulama listesi** (aşağıda) tamamla; ekran görüntüleri `docs/canli-dogrulama/` klasörüne
- [ ] Canlı URL ve GitHub bağlantısını README ve **kapak sayfası künyesine** yaz (birebir uyumlu)
- [ ] Depoyu danışmana paylaş (özel depoya erişim ver); `faz-21-tamam` ve `v1.0.0` etiketlerini at

## Canlı Doğrulama Listesi
- [ ] `https://alan-adiniz` açılıyor, tarayıcıda kilit simgesi var, sertifika geçerli
- [ ] `http://` otomatik `https://`'e yönleniyor
- [ ] Kayıt → e-posta → giriş → çıkış
- [ ] Gelir/gider ekle, düzenle, sil; listeleme, arama, filtre
- [ ] Günlük/haftalık/aylık/yıllık özetler doğru
- [ ] Borç ve taksit ekle, ödendi işaretle
- [ ] Hatırlatma e-postası ve uygulama içi bildirim geliyor
- [ ] Bütçe ve tasarruf hedefi çalışıyor
- [ ] YZ kategori önerisi, içgörüler, tahmin ve risk çalışıyor
- [ ] Rapor görüntüleme, PDF ve CSV indirme çalışıyor
- [ ] Asistan sohbeti çalışıyor, başka kullanıcı verisi vermiyor
- [ ] Şifre sıfırlama, 2 adımlı doğrulama, hesap silme çalışıyor
- [ ] Mobil telefon ve masaüstü tarayıcıda test edildi; yüksek kontrast ve büyük yazı çalışıyor
- [ ] Lighthouse (canlı site, mobil) hedefleri karşılıyor

## Teknik notlar
- Sunucu bilgilerini, SSH anahtarlarını ve `.env`'i **asla** GitHub'a yükleme.
- Sorun çıkarsa `docs/yayin.md`'deki geri alma (rollback) planını uygula.

## 4 İlke Kontrolü
- [x] **Güvenlik:** HTTPS zorunlu + HSTS; güvenlik duvarı ve SSH sertleştirme talimatları hazır; DB dışarıya yayınlanmıyor; sır şablonları gizli tutularak sunucuya hazırlanacak; yedek GPG ile şifreleniyor.
- [x] **Performans ve Hız:** Nginx gzip + statik varlık önbelleği ve uygulama sağlık kontrolü yapılandırıldı; canlı Lighthouse ve kaynak ölçümü canlı sunucuda yapılacak.
- [x] **UX:** Üretim yönlendirmeleri, hata/kırılma sınırları ve e-posta alan adı ayarları şablonlandı; canlı akışlar gerçek sunucuda denenecek.
- [x] **Front-End Tasarım:** Mevcut mobil/masaüstü ve erişilebilirlik yapılandırması korundu; canlı ortam varlıklarının doğrulaması sunucuda yapılacak.

## Uç Durum Testleri
- [ ] Sunucu yeniden başlatılınca uygulama ve DB otomatik açılıyor
- [ ] Sertifika yenileme kuru çalıştırması (`certbot renew --dry-run`) başarılı
- [ ] `www` olmadan/ile alan adı doğru yönleniyor
- [ ] Çok sayıda eşzamanlı istekte uygulama ayakta kalıyor
- [ ] Yetkisiz kullanıcı, korumalı adreslere doğrudan gittiğinde girişe yönleniyor

## Bitiş Kriterleri
Canlı sistem SSL ile erişilebilir; tüm fonksiyonlar doğrulanmış; kapak sayfası ve README künyesi canlı URL ve GitHub bağlantısıyla güncel; danışmana teslim edilmiş.

## Faz Sonu Notu
Yerel üretim dağıtım paketi tamamlandı: Docker Compose uygulama için yeniden başlatma ve `/api/saglik` sağlık kontrolü aldı, PostgreSQL dışarıya port açmıyor, Nginx HTTP→HTTPS yönlendirme, gzip, statik önbellek ve güvenlik başlıkları için hazırlandı, GPG yedek/geri yükleme betikleri eklendi ve `.env.production.example` ile yayın talimatları güncellendi.

GitHub: https://github.com/sudenazalbayrak/finasist

Gerçek sunucu, alan adı, Let's Encrypt sertifikası, SMTP sağlayıcısı, DNS, VPS erişimi, uptime servisi, danışman teslimi, canlı ekran görüntüleri ve GitHub canlı URL/metadatası bu çalışma ortamında bulunmadığı için dış sistem doğrulamaları tamamlanmadı. Bu bilgiler ayrıca sırları kod deposuna eklemeden güvenli üretim ortamına girilmelidir.

Yerel doğrulama:
- `npm run lint`: geçti
- `npm run typecheck`: geçti
- `npm run test`: 29 dosya, 105 test geçti
- `npm run build`: üretim derlemesi geçti
- PostgreSQL 18 Docker kapsayıcısı başladı; 8 migrasyon bekleyen migrasyon olmadan doğrulandı
- `GET /api/saglik`: veritabanı açıkken `200` ve `{"durum":"hazir","veritabani":"hazir"}`
- Korunan `/` adresi oturum yokken `/giris?next=%2F` adresine `307` yönlendirdi
- Üretim sunucusu canlı sırlar olmadan beklenen ortam doğrulama hatasıyla durdu; sırlar sunucu ortamına eklenmeden canlı başlatma yapılmadı
