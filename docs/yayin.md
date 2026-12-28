# FinAsist Üretim Yayın Planı

## Sunucu kurulum

1. Ubuntu Server LTS kurulur; Docker Engine ve Compose plugin'i yüklenir.
2. Uygulama `/opt/finasist` altında tutulur.
3. PostgreSQL portu dış ağlara açılmaz.
4. Nginx yalnızca `127.0.0.1:3000` uygulama portuna vekil eder.
5. Let's Encrypt ile HTTPS etkinleştirilir.
6. Gizli değerler sunucuda `.env.production` dosyasında, `chmod 600` ile tutulur.

Nginx kurulumu ve sertifika örneği:

```bash
sudo apt update
sudo apt install -y nginx certbot python3-certbot-nginx ufw fail2ban
sudo ufw default deny incoming
sudo ufw default allow outgoing
sudo ufw allow 22/tcp
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
sudo cp nginx/finasist.conf /etc/nginx/sites-available/finasist
sudo ln -s /etc/nginx/sites-available/finasist /etc/nginx/sites-enabled/finasist
sudo nginx -t
sudo certbot --nginx -d finasist.example.com -d www.finasist.example.com
sudo certbot renew --dry-run
```

## Ortam değişkenleri

- `.env.example` tamamlanan değerlerin şablonudur.
- Her sır, geliştirme dizilerinden bağımsız olarak `openssl rand -base64 32` ile yeniden üretilir.
- `DATABASE_URL` yalnızca DML yetkili kullanıcıya bağlanır.
- `MIGRATION_DATABASE_URL` geçiş sırasında yönetici izinli ayrı kullanıcıdır.
- `APP_URL` üretim HTTPS alan adıdır.
- SMTP, Claude API ve günlük kota değerleri gerçek üretim değerleriyle doldurulur.

Başlatma sırasında Zod, eksik veya hatalı değerlerde uygulamayı çalıştırmaz.

## Veritabanı geçişleri

```bash
docker compose -f docker-compose.prod.yml --env-file .env.production run --rm app npm run db:migrate
docker compose -f docker-compose.prod.yml --env-file .env.production up -d --build
```

Seed üretim ortamında çalışmaz.

## Yedekleme ve geri yükleme

Günlük yedekleme için `scripts/backup.ps1` veya sunucudaki eşdeğer `pg_dump` işi kullanılır.

- Yedekler GPG ile şifrelenir.
- Saklama süresi: 30 gün.
- Geri yükleme denemesi en az ayda bir yapılır.
- Geri yükleme öncesi uygulama bakıma alınır.
- Şifreli yedeğin çözülmesi ve boş bir PostgreSQL veritabanına geri yüklenmesi doğrulanır.

Örnek güvenli yedek:

```bash
pg_dump --format=custom --no-owner "$DATABASE_URL" | gpg --symmetric --cipher-algo AES256 --output "/var/backups/finasist-$(date +%F).dump.gpg"
find /var/backups -name 'finasist-*.dump.gpg' -mtime +30 -delete
```

Geri yükleme:

```bash
gpg --decrypt finasist-YYYY-MM-DD.dump.gpg | pg_restore --clean --if-exists --dbname="$DATABASE_URL"
```

Depodaki uygulama otomasyonu Ubuntu sunucusunda kullanılabilir:

```bash
chmod 600 .env.production
scripts/backup.sh <GPG alıcı>
scripts/restore.sh /var/backups/finasist/finasist-YYYYMMDDT000000Z.dump.gpg
```

## Güncelleme

1. Önceki sürümün etiketi alınır.
2. Veritabanı yedeği alınır.
3. `prisma migrate deploy` çalıştırılır.
4. Yeni Docker imajı oluşturulur ve başlatılır.
5. `/api/saglik` 200 döndürür.
6. Kritik giriş, işlem, borç ve rapor akışları denenir.

## Geri alma

1. Yeni sürümün kapsayıcısı durdurulur.
2. Önceki imaj etiketiyle uygulama başlatılır.
3. Geriye dönük olmayan geçişler yalnızca imaj geri alındıktan sonra manuel, yedekli ve onaylı biçimde çözülür.
4. Sağlık kontrolü ve kritik akışlar tekrar doğrulanır.

## İzleme

- Docker logları en fazla 10 MB × 7 dosya döndürür.
- Loglara kişisel/finansal veri yazılmaz.
- `/api/saglik`, DB sorgusu olmadan uygulama ve DB erişimini kontrol eder.

## Hatırlatma görevi

Cron girdisi isteği korumalı iç uç noktaya gönderir:

```cron
*/15 * * * * curl -fsS -H "Authorization: Bearer ${CRON_SECRET}" https://finasist.example.com/api/odeme-hatirlatma >/dev/null
```
