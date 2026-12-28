# FinAsist: Yapay Zekâ Destekli Kişisel Finans Yönetim Web Uygulaması

**Hazırlayan:** Sude [Soyad] • **Program:** Yapay Zekâ Operatörlüğü / Robotik ve Yapay Zekâ (1. Sınıf)
**Ders:** Güncel Yapay Zekâ Uygulamaları • **Danışman:** Öğr. Gör. Celal DEMİR
**Kurum:** Bartın Üniversitesi, Bartın Meslek Yüksekokulu, Elektronik ve Otomasyon Bölümü
**Tarih:** Aralık 2026

> Not: Proje adı (FinAsist) geçicidir; kapak sayfası ve README.md ile birebir uyumlu olacak şekilde güncellenebilir.

---

## Özet

FinAsist; bireylerin gelir ve giderlerini kolayca kaydedebildiği, harcamalarını kategori bazında günlük, haftalık, aylık ve yıllık olarak izleyebildiği, borç ve taksitlerini takip edebildiği, ödeme hatırlatmaları alabildiği ve gelirine göre yapay zekâ destekli tasarruf ve yatırım önerileri sunan bir web uygulamasıdır. Uygulama; yüksek güvenlik, hızlı çalışma ve yaşlı kullanıcıların da rahatça kullanabileceği sade bir arayüz ilkeleriyle tasarlanmıştır. Sistem, sekiz ana modül altında birleşik bir bütün olarak geliştirilecektir.

**Anahtar kelimeler:** kişisel finans, bütçe yönetimi, yapay zekâ, harcama analizi, borç takibi, erişilebilirlik, web uygulaması

---

## 1. Giriş

Günümüzde birçok kişi maaşının veya gelirinin nereye gittiğini tam olarak bilmemektedir. Kredi kartı taksitleri, faturalar, kira, abonelikler ve ani harcamalar bir araya geldiğinde kişinin mali durumunu takip etmesi zorlaşır. Mevcut finans uygulamalarının önemli bir kısmı ya karmaşık bir arayüze sahiptir ya da yalnızca basit kayıt tutmaktan öteye geçmez. Bu proje, yapay zekâ teknolojilerini kullanarak finansal takibi hem kolaylaştırmayı hem de kullanıcıya anlamlı yönlendirmeler sunmayı hedefler.

## 2. Problem Tanımı

Projenin çözmeyi hedeflediği temel problemler şunlardır:

1. **Harcama körlüğü:** Kullanıcılar nelere ne kadar para harcadıklarının farkında değildir; ay sonunda paranın nereye gittiğini anlayamazlar.
2. **Dağınık borç ve taksit takibi:** Kredi kartı, tüketici kredisi, taksitli alışveriş ve kişisel borçlar farklı yerlerde tutulur; vadeler unutulur, gecikme faizi ödenir.
3. **Ödeme unutkanlığı:** Fatura, kira, taksit gibi düzenli ödemelerin tarihleri kaçırılır.
4. **Plansız tasarruf ve yatırım:** Gelirin ne kadarının biriktirilebileceği veya nasıl değerlendirilebileceği konusunda yönlendirme eksiktir.
5. **Karmaşık ve erişilemez arayüzler:** Mevcut uygulamalar yaşlı kullanıcılar için küçük yazı, kalabalık ekran ve zor menülerle kullanım güçlüğü yaratır.
6. **Güvenlik kaygısı:** Finansal veriler hassastır; kullanıcılar verilerinin korunduğundan emin olmak ister.

## 3. Projenin Amacı

Kullanıcının finansal durumunu tek bir yerden, anlaşılır ve güvenli biçimde yönetmesini sağlayan; harcama alışkanlıklarını yapay zekâ ile analiz eden, ödemeleri hatırlatan ve gelirine uygun tasarruf/yatırım önerileri sunan hızlı ve kolay kullanımlı bir web uygulaması geliştirmektir.

**Alt hedefler:**
- Gelir ve gider kaydını birkaç adımda yapılabilir hâle getirmek
- Harcamaları kategorilere ve zaman dilimlerine göre görünür kılmak
- Borç ve taksitleri vade takvimiyle yönetmek
- Zamanında ödeme için otomatik hatırlatma sağlamak
- Gelire göre kişiselleştirilmiş tasarruf ve yatırım bilgilendirmesi sunmak
- Her yaştan kullanıcının rahatça kullanabileceği bir arayüz oluşturmak

## 4. Çözüm Mimarisi

### 4.1. Genel Yapı

Sistem üç katmanlı bir mimariyle tasarlanacaktır:

| Katman | Görev |
|---|---|
| **Ön yüz (Front-End)** | Kullanıcı arayüzü, grafikler, formlar, erişilebilirlik ayarları |
| **Arka yüz (Back-End / API)** | İş mantığı, kimlik doğrulama, veri işleme, hatırlatma zamanlayıcıları |
| **Veri ve yapay zekâ katmanı** | Veritabanı, harcama sınıflandırma, tahmin modelleri ve yapay zekâ asistanı |

Kullanılacak teknolojiler ve sürümleri, Yol Haritası (C aşaması) belgelerinde kesin olarak belirlenecektir. Planlanan genel teknoloji sınıfları: modern bir JavaScript/TypeScript web çatısı, ilişkisel veritabanı (PostgreSQL gibi), güvenli oturum yönetimi ve büyük dil modeli (LLM) API'si.

### 4.2. Sekiz Ana Modül

**1. Kullanıcı ve Hesap Yönetimi**
Kayıt, giriş, şifre sıfırlama, profil yönetimi. Şifreler güçlü algoritmalarla (ör. bcrypt/argon2) özetlenerek saklanır; isteğe bağlı iki aşamalı doğrulama sunulur. Her kullanıcı yalnızca kendi verisine erişir.

**2. Gelir-Gider ve İşlem Yönetimi**
Gelir ve giderlerin tutar, kategori, tarih ve açıklama ile eklenmesi, düzenlenmesi ve silinmesi. Düzenli (tekrarlayan) işlemler için otomatik kayıt desteği. Arama ve filtreleme.

**3. Yapay Zekâ Destekli Harcama Analizi**
Harcamaların otomatik kategorilendirilmesi, "en çok para harcanan alanlar" analizi, olağan dışı harcamaların tespiti ve alışkanlık yorumları. Sonuçlar günlük, haftalık, aylık ve yıllık olarak listelenir.

**4. Akıllı Bütçe ve Tasarruf Yönetimi**
Kategori bazlı bütçe limitleri, limit aşımında uyarı, tasarruf hedefi belirleme ve hedefe ilerleme takibi. Gelire göre yapay zekâ destekli tasarruf ve genel yatırım bilgilendirmeleri.

**5. Borç ve Taksit Yönetimi**
Borç ve taksitlerin toplam tutar, kalan tutar, aylık ödeme ve vade bilgisiyle kaydı; ödeme takvimi; **yaklaşan ödemeler için hatırlatma** (uygulama içi bildirim ve e-posta).

**6. Finansal Tahmin ve Risk Analizi**
Geçmiş verilere dayanarak gelecek ay gelir/gider tahmini, nakit akışı uyarıları, borç yükü oranı ve "ay sonunu getirememe" riskinin erken bildirimi.

**7. Finansal Raporlama ve Görselleştirme**
Pasta, çubuk ve çizgi grafiklerle harcama dağılımı ve trendler; dönemsel raporlar; PDF/CSV olarak dışa aktarma.

**8. Kişisel Finans Asistanı**
Kullanıcının doğal dille soru sorabildiği sohbet tabanlı yapay zekâ asistanı (ör. "Bu ay market harcamam geçen aya göre nasıl?", "Tasarruf için ne yapabilirim?"). Asistan yalnızca ilgili kullanıcının kendi verisine dayanarak yanıt verir.

### 4.3. Tasarım İlkeleri (Proje Boyunca Önceliklendirilecek 4 İlke)

**(i) Güvenlik**
- Şifrelerin güvenli özetlenmesi, HTTPS/SSL zorunluluğu
- Giriş denemesi sınırlama (brute-force koruması)
- SQL injection, XSS ve CSRF'e karşı koruma; girdi doğrulama
- Yetkilendirme kontrolü (kullanıcı yalnızca kendi verisini görür)
- Hassas anahtarların `.env` dosyasında tutulması, GitHub'a yüklenmemesi
- KVKK'ya uygun veri işleme; yapay zekâya gereksiz kişisel veri gönderilmemesi

**(ii) Performans ve Hız**
- Veritabanı indeksleri ve sayfalama
- Ağır hesapların (raporlar, tahminler) önbelleğe alınması
- Görsellerin ve kodun optimize edilmesi, yavaş yüklenen bileşenlerin geç yüklenmesi
- Hedef: ilk sayfa yüklemesinin hızlı, etkileşimlerin anlık hissedilmesi

**(iii) Kullanıcı Deneyimi (UX)**
- Az adımda işlem: gelir/gider ekleme en fazla birkaç dokunuşla
- Sade menü, net yönlendirme, anlaşılır hata mesajları
- Boş durumlarda ve ilk kullanımda yönlendirici ipuçları
- Yaşlı kullanıcılar için: büyük yazı boyutu seçeneği, yüksek kontrast modu, geniş dokunma alanları, sade dil, gereksiz teknik terimlerden kaçınma

**(iv) Front-End Tasarım Kalitesi**
- Tutarlı renk, yazı tipi ve boşluk sistemi
- Mobil, tablet ve masaüstünde uyumlu (responsive) tasarım
- Erişilebilirlik standartlarına (WCAG) uygun kontrast ve klavye kullanımı
- Grafiklerin okunaklı ve anlamlı olması

## 5. Hedef Kitle

- **Bireysel kullanıcılar ve çalışanlar:** Aylık gelir-gider dengesini takip etmek isteyenler
- **Öğrenciler ve genç yetişkinler:** İlk kez bütçe yönetmeyi öğrenenler
- **Taksit ve kredi kullanıcıları:** Birden fazla borcu olanlar
- **Emekliler ve yaşlı kullanıcılar:** Sade ve büyük yazılı bir arayüze ihtiyaç duyanlar
- **Aileler:** Ev bütçesini düzenli yönetmek isteyenler

## 6. Beklenen Kazanımlar

**Kullanıcı açısından:**
- Paranın nereye gittiğinin net görülmesi ve gereksiz harcamaların azalması
- Gecikmiş ödeme ve faiz kaybının önlenmesi
- Düzenli tasarruf alışkanlığı ve hedef odaklı birikim
- Finansal konularda bilinç ve özgüven artışı
- Teknolojiye uzak kullanıcıların da dijital finans yönetimine erişebilmesi

**Öğrenci (proje geliştirici) açısından:**
- Yapay zekâ destekli yazılım geliştirme sürecini baştan sona deneyimleme
- Güvenlik, performans ve UX ilkelerini gerçek bir projede uygulama
- Git/GitHub ile sürüm yönetimi ve sunucuya canlı yayına alma becerisi
- Fazlara bölünmüş, planlı proje yönetimi deneyimi

## 7. Sınırlılıklar ve Etik Not

- Uygulamanın sunduğu yatırım ve tasarruf önerileri **genel bilgilendirme amaçlıdır**; yatırım danışmanlığı değildir. Kullanıcıya bu durum açıkça belirtilecektir.
- Yapay zekâ çıktıları hatalı olabilir; kritik kararlar için kullanıcı uyarılacaktır.
- Proje, bankalarla doğrudan entegrasyon yapmaz; veriler kullanıcı tarafından girilir (ileride geliştirilebilir).

## 8. Proje Geliştirme Yaklaşımı

Proje, bölüm onay çizelgesindeki A–F aşamalarına uygun yürütülecektir: önce proje dosyası ve makale, ardından faz faz yol haritası (`faz-1.md`, `faz-2.md` …), her fazın ayrı bir yapay zekâ sohbetinde sırayla geliştirilmesi, yerel testler, üretim hazırlığı ve sunucuya yayın. Tüm geliştirme GitHub üzerinden düzenli olarak sürdürülecektir.

## 9. Sonuç

FinAsist; kişisel finans yönetimini kolay, güvenli ve herkes için erişilebilir hâle getirmeyi amaçlayan, yapay zekâdan yalnızca bir "süs" olarak değil, harcama analizi, tahmin ve kişisel asistanlık gibi gerçek ihtiyaçlar için yararlanan bir projedir. Sekiz modülün bütünleşik çalışması sayesinde kullanıcı, gelirinden borcuna, tasarrufundan ödeme takvimine kadar tüm finansal durumunu tek bir yerden görebilecektir.
