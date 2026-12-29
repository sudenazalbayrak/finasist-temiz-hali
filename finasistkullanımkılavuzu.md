# FinAsist – Kullanım Kılavuzu

## 1. Proje Hakkında

**FinAsist**, bireysel kullanıcıların gelir, gider, düzenli ödeme kuralları, borç ve taksit süreçlerini tek bir panelden takip etmelerini sağlayan kişisel finans yönetimi web uygulamasıdır.

* **Erişilebilirlik:** Arayüzdeki yazı boyutları ve tasarım, her yaştan kullanıcının rahat okuyabileceği ve kolayca kullanabileceği şekilde standart ve net tutulmuştur.

* **Teknoloji Altyapısı:** Next.js, PostgreSQL, Prisma ORM ve Docker.

* **Geliştirici:** Sude Naz Albayrak (Bartın Üniversitesi – Yapay Zeka Operatörlüğü)

* **Depo:** `https://github.com/sudenazalbayrak/finasist-temiz-hali.git` (güncel dal: `main`)

## 2. İçerik ve Modüller (Neler Var?)

Uygulama arayüzü ve yönetim ekranları şu temel bölümlerden oluşur:

* **Özet:** Genel finansal durumun, toplam gelir-gider dengesinin ve yaklaşan ödemelerin hızlıca görüldüğü ana ekrandır.

* **İşlemler:** Günlük gelir ve gider kayıtlarının eklendiği, filtrelendiği ve düzenlendiği bölümdür.

* **Ödemeler ve Tekrarlayan Kurallar (`/odemeler`):** Kira, fatura veya abonelik gibi düzenli ödemelerin takip edildiği ve **`Ödendi`** butonu ile bütçeden düşüldüğü alandır.

* **Borç ve Taksit Yönetimi (`/borclar`):** Toplam borçların, kalan bakiyelerin ve taksit planlarının yönetildiği ekrandır. Tekrar eden (mükerrer) taksit oluşumunu önlemek için arka planda `idempotencyKey` kontrolü çalışır.

* **Raporlar:** Kategori bazlı harcamaların ve dönemsel finansal özetlerin analiz edildiği raporlama ekranıdır.

* **Admin Paneli (`/admin`):** Yalnızca yetkili yönetici hesabının (`su***@gmail.com`) erişebildiği yönetim ekranıdır.

## 3. Kurulum ve Başlatma (Windows + Docker)

Uygulamayı yerel bilgisayarda çalıştırmak için **Docker Desktop**, **Node.js** ve **Git** kurulu olmalıdır.

### Adım 1: Projeyi ve Ortam Değişkenlerini Hazırlayın

VS Code terminalinde proje klasörüne gidin. `.env` dosyasının mevcut olduğundan ve veritabanı ile e-posta (şifre sıfırlama) ayarlarının tanımlı olduğundan emin olun.

> **Doğrulama:** `.env` dosyası proje kök dizinindedir ve `.gitignore` içinde olduğu için GitHub'a yüklenmez.

### Adım 2: PostgreSQL Konteynerini Başlatın

Docker Desktop'ı açın ve `finasist-postgres-1` veritabanı konteynerinin çalıştığından emin olun.

> **Doğrulama:** Docker Desktop ekranında `finasist-postgres-1` konteyneri yeşil (**Running**) durumunda görünür.

### Adım 3: Uygulamayı Çalıştırın

Terminal üzerinden proje bağımlılıklarını yükleyip geliştirme sunucusunu başlatın:

```
npm install
npm run dev
```

Ardından tarayıcıdan uygulamanın yerel adresini açın.

> **Doğrulama:** Tarayıcıda FinAsist giriş veya Özet ekranı hatasız açılır.

## 4. Nasıl Kullanılır? (Adım Adım)

### A. Giriş ve Şifre Sıfırlama

1. Kayıtlı e-posta ve şifrenizle sisteme giriş yapın.

2. Şifrenizi unuttuysanız giriş ekranındaki şifre sıfırlama bağlantısını kullanın; sıfırlama bağlantısı gerçek Gmail entegrasyonu üzerinden e-posta adresinize gönderilir.

### B. Gelir / Gider Ekleme ve Takip

1. Sol menüden **İşlemler** sayfasına geçin.

2. İşlem türünü (Gelir veya Gider), tutarı, kategoriyi ve tarihi girerek kaydedin.

3. Eklenen kayıtlar otomatik olarak **Özet** ve **Raporlar** ekranındaki toplamları günceller.

### C. Ödemeler ve Tekrarlayan Kurallar

1. **Ödemeler** sayfasından düzenli ödeme kuralı oluşturun.

2. Ödeme günü geldiğinde veya ödemeyi yaptığınızda ilgili satırdaki **`Ödendi`** butonuna tıklayın; tutar bütçeden otomatik olarak düşülür.

3. Artık geçerli olmayan bir düzenli ödemeyi kural listesinden silebilirsiniz.

### D. Borç ve Taksit Ekleme

1. **Borçlar** (`/borclar`) sayfasına gidin ve yeni borç kaydı oluştururken toplam anapara ile taksit bilgilerini girin.

2. Sistem, kalan borcun anaparayı aşmasını engeller ve her taksiti veritabanında benzersiz bir anahtarla (`idempotencyKey`) kaydederek çift kayıt oluşmasını önler.

### E. Raporları İnceleme

1. **Raporlar** sekmesine girerek aylık/dönemsel harcama dağılımını ve kategori bazlı özetleri inceleyin.

## 5. Güvenlik ve Veri Bütünlüğü Önlemleri

* **Yetkilendirme:** Yönetici paneli (`/admin`) yalnızca yetkili hesaba (`su***@gmail.com`) açıktır.

* **Gizli Bilgiler:** Veritabanı bağlantı adresleri ve şifreler `.env` dosyasında tutulur ve `.gitignore` sayesinde depoya gönderilmez.

* **Çift İşlem Koruması:** Borç ve taksit oluşturma işlemlerinde `idempotencyKey` ve Prisma `$transaction` yapıları kullanılarak tutarsız veya mükerrer veri kaydı engellenir.

## 6. Sık Karşılaşılan Sorunlar ve Çözümleri

| Sorun | Olası Neden | Çözüm | 
| ----- | ----- | ----- | 
| **Veritabanı bağlantı hatası** | Docker konteyneri kapalıdır. | Docker Desktop'ı açıp `finasist-postgres-1` konteynerini başlatın. | 
| **Ödeme bütçeden düşmüyor** | İlgili ödeme hâlâ bekliyor durumundadır. | `/odemeler` sayfasında ödeme satırındaki **`Ödendi`** butonuna tıklayın. | 
| **Aynı taksitin birden fazla görünmesi** | Önceki sürümde mükerrer anahtar kontrolünün atlanması. | Güncel `main` dalındaki sürümü kullanın; `debt-sync.ts` üzerinden benzersiz anahtar kontrolü aktiftir. | 
| **Sol alt köşede geliştirici simgesi görünüyor** | Uygulama geliştirme (`dev`) modunda çalışıyordur. | Bu Next.js geliştirme simgesi yalnızca geliştirme ortamında görünür, üretim (build) ortamında yer almaz. |