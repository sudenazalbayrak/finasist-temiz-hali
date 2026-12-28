# Faz 10 — Ödeme Takvimi ve Hatırlatmalar

**Modül:** 5. Borç ve taksit yönetimi • **Önceki faz:** Faz 9 • **Tahmini süre:** 2-3 gün
**Bu sohbette yalnızca bu dosyayı ve `AGENTS.md` dosyasını oku.**

## Amaç
Yaklaşan ödemelerin (taksit, fatura, kira, abonelik) takvimde görünmesi ve kullanıcıya uygulama içi bildirim + e-posta ile zamanında hatırlatılması.

## TODO
- [x] Ödeme kalemi: borç taksitleri + tekrarlayan **fatura/kira/abonelik** ödemeleri (tek yerde birleşik "Ödemeler")
- [x] Ödeme takvimi: liste görünümü (Bu hafta, Bu ay, Sonraki) + aylık takvim görünümü
- [x] Ana sayfada "Yaklaşan ödemeler" kartı (en yakın 5)
- [x] Hatırlatma ayarları: kaç gün önce (7 gün, 3 gün, 1 gün, vade günü); kanal seçimi (uygulama içi / e-posta); sessiz saatler
- [x] Hatırlatma üretici görev: günlük çalışan, **idempotent** (aynı hatırlatma iki kez gitmez; `PaymentReminder` tablosunda kayıt)
- [x] Görev, sunucu `cron` ile korumalı iç uç noktayı çağırır (`CRON_SECRET`, sabit-zamanlı karşılaştırma)
- [x] Uygulama içi bildirim merkezi (zil simgesi + "Bildirimler" sayfası), okundu işaretleme
- [x] E-posta şablonu: sade, büyük puntolu, tutar + vade + tek bağlantı; abonelikten çıkma bağlantısı
- [x] Geciken ödeme için en çok 1 nazik ek hatırlatma
- [x] "Ödendi" işaretlenince hatırlatma durur
- [x] Testler: hatırlatma zamanı hesabı, çift gönderim engeli, saat dilimi, sessiz saat

## Teknik notlar
- Aynı ödeme için en çok 3 hatırlatma (bildirimi bunaltma).
- E-posta hatasında yeniden deneme (en çok 3) ve başarısızlığın kaydı.
- İç uç nokta dışarıdan çağrılamaz hâle getirilir (gizli anahtar + hız sınırı).

## 4 İlke Kontrolü
- [x] **Güvenlik:** Cron uç noktası `CRON_SECRET` ile korunuyor; e-posta içinde hassas veri (tam borç dökümü, kimlik) yok; abonelikten çıkma bağlantısı imzalı; hatırlatma yalnızca ilgili kullanıcıya gidiyor.
- [x] **Performans ve Hız:** Görev toplu sorgu ve gruplu gönderimle çalışıyor (N+1 yok); e-posta gönderimi isteği bloklamıyor; takvim görünümü tek sorguyla besleniyor.
- [x] **UX:** Hatırlatma tercihleri basit (hazır seçenekler); bildirim metni net ("Cuma günü 1.250 ₺ taksit ödemeniz var"); sessiz saat ve kapatma kolay; "Ödendi" bildirimden tek dokunuşla.
- [x] **Front-End Tasarım:** Takvimde günler büyük ve dokunması kolay; ödeme günleri renk + sayı rozeti ile; e-posta şablonu mobil uyumlu ve yüksek kontrastlı.

## Uç Durum Testleri
- [x] Görev iki kez çalışınca çift e-posta/bildirim yok
- [x] Bugün vadesi gelen, yarın vadesi gelen ve ay sonu vadeli ödemeler
- [x] Kullanıcı bildirimleri kapatmışsa hiçbiri gitmiyor
- [x] E-posta sunucusu kapalıyken görev çökmüyor, uygulama içi bildirim yine oluşuyor
- [x] Yanlış/eksik `CRON_SECRET` ile uç nokta 401 veriyor

## Bitiş Kriterleri
Hatırlatmalar zamanında ve tek sefer üretiliyor; takvim doğru çalışıyor; komut seti hatasız.

## Faz Sonu Notu
**Faz 10 tamamlandı.**

- Ödeme takvimi `/odemeler`, bildirim merkezi `/bildirimler`, ana sayfa yaklaşan ödemeler kartı ve hatırlatma ayarları eklendi.
- `PaymentReminder` modeline idempotent kaynak anahtarı, okuma durumu, kanal ve e-posta yeniden deneme alanları eklenildi.
- `/api/odeme-hatirlatma` uç noktası `CRON_SECRET` ile sabit-zamanlı karşılaştırma ve hız sınırıyla korundu.
- İmzalı abonelikten çıkma bağlantısı ve mobil uyumlu e-posta şablonu hazırlandı.
- Doğrulama: lint, typecheck, 53 test, üretim derlemesi ve 401 uç durum testi geçti; migration yerel PostgreSQL'de uygulandı.
