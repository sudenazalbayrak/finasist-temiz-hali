# Veritabanı

## Ortam

- PostgreSQL 18 Docker Compose servisi: `postgres`
- Migration kullanıcı adı: `finasist_migration`
- Çalışma zamanı kullanıcısı: `finasist_app`
- `DATABASE_URL`: uygulama işlemleri için DML yetkili kullanıcı
- `MIGRATION_DATABASE_URL`: migrationları uygulayan yönetici kullanıcı
- Tarihler UTC'de saklanır; kullanıcı görüntüleme zamanı `Europe/Istanbul`
- Para birimi kuruş cinsinden `BIGINT`'tir

## Çalıştırma

```powershell
docker compose up -d postgres
npm run db:generate
npm run db:migrate:dev
npm run db:seed
```

Seed yalnızca `NODE_ENV !== production` olduğunda çalışır ve gerçek kullanıcı veya üretim verisi oluşturmaz.

## ER Şeması

```mermaid
erDiagram
  User ||--o{ Session : owns
  User ||--o{ PasswordResetToken : owns
  User ||--o{ TotpSecret : owns
  User ||--o{ AuditLog : owns
  User ||--o{ Category : owns
  User ||--o{ Transaction : owns
  User ||--o{ RecurringRule : owns
  User ||--o{ Debt : owns
  User ||--o{ Installment : owns
  User ||--o{ PaymentReminder : owns
  User ||--o{ Budget : owns
  User ||--o{ SavingsGoal : owns
  User ||--o{ AiInsight : owns
  User ||--o{ AiUsage : owns
  User ||--o{ ChatMessage : owns
  Category o|--o{ Transaction : categorizes
  RecurringRule o|--o{ Transaction : generates
  Category o|--o{ Budget : limits
  Debt ||--o{ Installment : contains
```

## Temel Alanlar

| Varlık | Alanlar | Amaç |
|---|---|---|
| User | email, name, passwordHash, timezone | Kullanıcı kimliği ve görünüm tercihi |
| Session | tokenHash, expiresAt | Oturum özeti ve geçerlilik süresi |
| PasswordResetToken | tokenHash, expiresAt, usedAt | Tek kullanımlık parola sıfırlama özeti |
| TotpSecret | secretEnc, enabled, verifiedAt | Şifreli TOTP bilgisi |
| AuditLog | action, entity, metadata, ipAddress | Güvenlik denetim kaydı |
| Category | name, type, color, icon | Gelir/gider kategori görünümü |
| Transaction | amount, type, date, categoryId, recurringId | Kuruş tutarlı işlem kaydı |
| RecurringRule | amount, frequency, nextDate, active | Tekrarlanan işlem kuralı |
| Debt | principal, outstanding, type, status | Alacak/borç durumu |
| Installment | amount, dueDate, paidAt | Borca ait taksit |
| PaymentReminder | title, amount, dueDate, paidAt | Ödeme hatırlatıcısı |
| Budget | limit, periodStart, periodEnd | Kategori veya genel bütçe limiti |
| SavingsGoal | targetAmount, savedAmount, targetDate | Tasarruf hedefi |
| AiUsage | date, requests, tokens | Kullanıcı başına günlük kota |
| AiInsight | kind, title, content | Kullanıcıya ait yapay zekâ özeti |
| ChatMessage | role, content | Yapay zekâ sohbet mesajı |

## Kısıtlar ve İndeksler

- Tüm kullanıcı verisi tabloları `userId` içerir ve kullanıcı silindiğinde `CASCADE` ile temizlenir.
- İşlem, tekrarlayan kurallar, taksit, hatırlatıcı, bütçe ve tasarruf tutarları pozitif veya şemasına göre sıfırdan büyük/küçük değildir.
- `Transaction.amount > 0` veritabanı düzeyinde zorlanır.
- `Session.tokenHash` ve `AiUsage(userId, date)` benzersizdir.
- Sorgular için `(userId, date)`, `(userId, categoryId, date)` ve `(userId, dueDate)` bileşik indeksleri vardır.
- Oturum ve parola sıfırlama anahtarları yalnızca hash olarak saklanır.

## Geri Alma (Rollback) Planı

Prisma uygulanan migration için SQL geri alma işlemi üretmez. `migrate resolve --rolled-back` yalnızca migration kaydının durumunu değiştirir, şemayı veya veriyi geri çevirmez.

- Üretim migration'ından önce yedek alınır ve geri yükleme ayrı bir veritabanında denenir.
- Uygulanmış migration geri alınacaksa doğrulanmış yedek ayrı bir veritabanına yüklenir. Şema ve veri denetimlerinden sonra kontrollü geçiş yapılır.
- Yedekten dönmenin uygun olmadığı durumlarda migration geçmişi düzenlenmez. Geriye dönük şema değişikliği gerekiyorsa etkisi incelenmiş yeni bir ileri migration hazırlanır.
- Yalnızca başarısız ve kısmen uygulanmış migration için, kısmi etkiler elle geri alındıktan sonra migration kaydı aşağıdaki komutla düzeltilir. Komut SQL'i kendisi geri almaz.

```powershell
npx prisma migrate resolve --rolled-back 20261216_initial_database_schema
```

`prisma migrate reset` veritabanını silip migration ve seed işlemlerini yeniden uygular. Yalnızca tamamen atılabilir yerel test veritabanında kullanılmalıdır. Migration dosyası elle silinmez.

## Performans Kontrolü

Örnek aylık özet sorgusu `(userId, date)` indeksini kullanır. PostgreSQL'de:

```sql
EXPLAIN ANALYZE
SELECT type, SUM(amount)
FROM "Transaction"
WHERE "userId" = '<test-user-id>'
  AND date >= TIMESTAMP '2026-12-01'
  AND date < TIMESTAMP '2027-01-01'
GROUP BY type;
```

100.000 test işlemi üretime seed edilmez. Yalnızca yerel performans ortamında kontrollü şekilde eklenir.
