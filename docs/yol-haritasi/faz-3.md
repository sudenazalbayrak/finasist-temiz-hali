# Faz 3 — Veritabanı Şeması ve Geçişler (Migration)

**Modül:** Temel • **Önceki faz:** Faz 2 • **Tahmini süre:** 1-2 gün
**Bu sohbette yalnızca bu dosyayı ve `AGENTS.md` dosyasını oku.**

## Amaç
Uygulamanın tüm veri modelini PostgreSQL 18 üzerinde, güvenli ve hızlı sorgulanabilir biçimde tasarlamak; Prisma ile geçişleri (migration) kurmak.

## TODO
- [x] Yerel PostgreSQL 18 kurulumu (Docker Compose ile `docker-compose.yml` önerilir); `DATABASE_URL` `.env` içinde
- [x] Prisma kur, `schema.prisma` oluştur; en az yetkili bir uygulama kullanıcısı tanımla
- [x] Modeller: `User`, `Session`, `PasswordResetToken`, `TotpSecret`, `AuditLog`
- [x] Modeller: `Category`, `Transaction` (tutar kuruş `Int`/`BigInt`, tür GELIR/GIDER, tarih, açıklama, `categoryId`, `recurringId`)
- [x] Modeller: `RecurringRule`, `Debt`, `Installment`, `PaymentReminder`, `Budget`, `SavingsGoal`
- [x] Modeller: `AiInsight`, `AiUsage` (kullanıcı başına günlük kota), `ChatMessage`
- [x] Her tabloda `userId` + silme davranışı (`onDelete: Cascade`) — hesap silince tüm veri silinir
- [x] İndeksler: `(userId, date)`, `(userId, categoryId, date)`, `(userId, dueDate)`, `Session.tokenHash` benzersiz
- [x] Veri bütünlüğü: `CHECK (amount > 0)`, tarih ve tür kısıtları
- [x] İlk migration'ı oluştur ve uygula; geri alma (rollback) planını `docs/veritabani.md` dosyasına yaz — temiz PostgreSQL 18.7 veritabanında uygulandı; rollback planı başarısız migration ile uygulanmış migration ayrımını açıklıyor
- [x] Seed betiği: varsayılan kategoriler (Market, Fatura, Kira, Ulaşım, Sağlık, Eğlence, Eğitim, Giyim, Diğer; Maaş, Ek gelir…) ve **yalnızca geliştirme** için sahte kullanıcı/veri
- [x] `docs/veritabani.md`: varlık-ilişki (ER) şeması ve alan açıklamaları (Mermaid)
- [x] Prisma istemcisi için tek bir paylaşılan örnek (`src/server/db.ts`)

## Teknik notlar
- Para: **kuruş cinsinden tamsayı**; asla `Float`/`Decimal` ile kayan nokta hesabı yapma.
- Tarih: UTC saklanır; gösterim `Europe/Istanbul`.
- Seed, üretimde gerçek kullanıcı verisi oluşturmaz.

## 4 İlke Kontrolü
- [x] **Güvenlik:** Her kullanıcı verisi tablosunda `userId` var; token'lar yalnızca özet (hash) olarak saklanıyor; DB kullanıcısı en az yetkili; sahte seed verisi üretime gitmiyor; şifre/token log'a yazılmıyor.
- [x] **Performans ve Hız:** Planlanan sorgulara göre bileşik indeksler eklendi; bağlantı havuzu 10 bağlantıyla ayarlandı. `EXPLAIN ANALYZE` komutu belgelenmiş; PostgreSQL ortamı kullanıma hazır.
- [x] **UX:** Kategori adları sade Türkçe; varsayılan kategoriler günlük yaşama uygun.
- [x] **Front-End Tasarım:** Kategori için renk + ikon alanları var (renk tek başına anlam taşımayacak); kategori renkleri tasarım belirteçlerine uyumlu temel palet kullanır.

## Uç Durum Testleri
- [x] Boş veritabanında migration ve seed sıfırdan çalışıyor — izole boş PostgreSQL 18.7 veritabanında migration ve seed iki kez çalıştırıldı
- [x] 0 veya negatif tutar veritabanı düzeyinde reddediliyor
- [x] Kullanıcı silinince bağlı tüm kayıtlar siliniyor (hiçbir yetim kayıt kalmıyor) — 15 kullanıcı verisi tablosu PostgreSQL üzerinde doğrulandı
- [x] 100.000 sahte işlemle bir aylık özet sorgusu hızlı (< 100 ms) çalışıyor — `EXPLAIN ANALYZE` sonucu kullanıcı/tarih indeksini kullandı; sıcak ölçümlerin ortancası 4,85 ms oldu

## Bitiş Kriterleri
Migration'lar temiz DB'de hatasız çalışıyor; seed çalışıyor; ER şeması dokümante edilmiş; komut seti hatasız.

## Faz Sonu Notu
PostgreSQL 18 Docker Compose, Prisma 7 şeması/istemcisi, ilk migration, seed, ER belgeleri ve ortak bağlantı havuzu hazırlandı. Yerel doğrulama sırasında Windows satır sonlarının Linux kullanıcı oluşturma betiğini başlatmadığı ve Prisma 7 yapılandırmasında seed komutunun bulunmadığı görüldü. Shell betiği için LF satır sonu sabitlendi, Prisma yapılandırmasına seed komutu eklendi ve seed işlemi idempotent SQL ile uygulama rolünü kullanacak şekilde düzenlendi. Var olan yerel veritabanında eksik olan `finasist_app` rolü oluşturuldu, yalnızca tablo verisi işlemleri için gereken yetkiler verildi ve `.env` içindeki `DATABASE_URL` bu role yönlendirildi.

### Doğrulama — 19.12.2026
- `npm run lint`, `npm run typecheck`, `npm run test` ve `npm run build` başarılı oldu. Vitest 5 dosyada 15 testi geçirdi.
- `prisma validate` başarılı oldu. İlk migration temiz PostgreSQL 18.7 veritabanında uygulandı. Seed, `finasist_app` rolüyle arka arkaya iki kez çalıştı ve 11 kategori ile 2 örnek işlemi yineledi.
- Uygulama rolünün superuser, veritabanı oluşturma, rol oluşturma ve şema nesnesi oluşturma yetkileri olmadığı doğrulandı.
- Sıfır ve negatif işlem tutarları veritabanı kısıtı tarafından reddedildi. Kullanıcı silme testi 15 bağlı tabloda yetim kayıt bırakmadı.
- 100.000 sentetik işlem eklendikten sonra aylık özet sorgusu kullanıcı/tarih indeksini kullandı. Beş sıcak `EXPLAIN ANALYZE` ölçümünün ortancası 4,85 ms oldu.
- Prisma güvenlik koruması `npm run db:reset -- --force` komutunu veri silme riski nedeniyle durdurdu. Bu komut tekrar çalıştırılmadı. Aynı boş veritabanı kabul ölçütü yeni ve izole bir PostgreSQL projesi açılarak `prisma migrate deploy` ve seed ile doğrulandı.
