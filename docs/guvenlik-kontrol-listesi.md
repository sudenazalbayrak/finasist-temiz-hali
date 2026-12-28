# Faz 19 — Güvenlik Kontrol Listesi

Kod incelemesi ve yerel otomatik kontrollerin özeti. Gerçek hesaplarla saldırı denemeleri ve dağıtım ortamı doğrulamaları ayrıca beklenmektedir.

## Yetkilendirme Matrisi

| Alan | Uçlar / sunucu fonksiyonları | Kontrol |
| --- | --- | --- |
| Kimlik doğrulama | `registerAction`, `loginAction`, `logoutAction`, `logoutAllAction`, `refreshSessionAction` | Giriş/kayıt açık uçlardır; Origin kontrolü ve deneme sınırı vardır. Oturum işlemleri mevcut oturumu doğrular. |
| Hesap | `requestPasswordResetAction`, `resetPasswordAction`, `changePasswordAction`, `updateProfileAction`, `saveAccessibilityPreferencesAction`, `beginTwoFactorAction`, `confirmTwoFactorAction`, `disableTwoFactorAction`, `verifyTwoFactorLoginAction`, `deleteAccountAction` | Açık parola sıfırlama adımları Origin ve hız sınırı kontrolü yapar; hesap işlemleri oturum ve kullanıcı kapsamı kullanır. |
| Asistan | `getChatHistory`, `clearChatHistory`, `deleteChatMessage` | `requireUser`; sohbet kayıtlarında `userId` filtresi. |
| Bütçe/hedef | `saveBudget`, `deleteBudget`, `saveSavingsGoal`, `adjustSavingsGoal`, `deleteSavingsGoal`, `createBudgetThresholdNotifications`, `getBudgetOverview` | `requireUser`; sahip olunan kategori, bütçe, hedef ve bildirimler `userId` ile kapsamlanır. |
| Borç/taksit | `saveDebt`, `deleteDebt`, `setInstallmentPaid`, `closeDebt` | `requireUser`; borç ve taksit sorguları kullanıcı kapsamındadır. |
| İçgörü | `getInsights`, `refreshInsights`, `setInsightFeedback` | `requireUser`; kayıt ve kota kullanıcı kapsamındadır. |
| Ödeme | `savePaymentPreferences`, `markReminderRead` | `requireUser`; hatırlatma güncellemesi `userId` ile kapsamlanır. |
| Rapor/tahmin | `getReport`, `getSummary`, `getForecast`, `getSavingsGuidance` | Oturum doğrulaması ve kullanıcı kapsamlı veri sorguları. |
| İşlem/kategori/tekrar | `ensureDefaultCategories`, `saveTransaction`, `deleteTransaction`, `restoreTransaction`, `saveCategory`, `hideCategory`, `listTransactions`, `saveRecurringRule`, `setRecurringRuleActive`, `deleteRecurringRule` | `requireUser`; işlem, kategori ve tekrar kuralları kullanıcı kapsamındadır. |
| API: asistan | `POST /api/asistan` | `requireUser`, `userId` kapsamı, gövde boyutu sınırı ve kullanıcı kotası. |
| API: veri indir | `GET /api/hesap/veri-indir` | `requireUser`; tüm veri kümeleri `userId` ile filtrelenir. |
| API: rapor dışa aktar | `GET /api/raporlar/disa-aktar` | `requireUser`, kullanıcı kapsamlı rapor ve hız sınırı. |
| API: ödeme cron | `POST /api/odeme-hatirlatma` | Sabit zamanlı Bearer sır karşılaştırması ve IP hız sınırı. |
| API: tekrar cron | `POST /api/tekrarlayan-gorev` | Sabit zamanlı Bearer sır karşılaştırması ve IP hız sınırı. |
| API: e-posta abonelikten çıkma | `GET /api/bildirimler/unsubscribe` | İmzalı abonelikten çıkma belirteci; rastgele kullanıcı kimliği kabul edilmez. |

## OWASP Top 10 Eşleştirmesi

| OWASP alanı | Kod incelemesindeki kontrol | Kalan doğrulama |
| --- | --- | --- |
| A01 Erişim denetimi | Oturum gerektiren eylem ve API'lerde `requireUser`; veri erişimlerinde kullanıcı kapsamı. | İki gerçek hesapla IDOR denemesi — Manuel test bekleniyor. |
| A02 Kriptografi | Oturum belirteçleri hash'lenir; çerezler `HttpOnly`, `Secure`, `SameSite=Lax`; cron sırları sabit zamanlı karşılaştırılır. | Canlı dağıtım başlık/çerez kontrolü — Manuel test bekleniyor. |
| A03 Enjeksiyon | Uygulama sorguları Prisma parametreleriyle; güvenilmeyen HTML çalıştırma noktası bulunmadı. | Arama/filtre alanlarında saldırı denemeleri — Manuel test bekleniyor. |
| A04 Güvensiz tasarım | Giriş, kayıt, parola sıfırlama, asistan, rapor ve cron yollarında kota/hız sınırları. | Prompt injection paketinin tüm senaryolarını çalıştırma — Manuel test bekleniyor. |
| A05 Güvenlik yapılandırması | Üretim CSP nonce kullanır; inline/eval izni yoktur. `nosniff`, çerçeve, referrer, izin ve HSTS başlıkları tanımlıdır. | Dağıtım ortamındaki SecurityHeaders kontrolü — Manuel test bekleniyor. |
| A06 Güvenlik açığı bulunan bileşenler | `npm audit` temiz; jsPDF güvenlik düzeltmesi içeren sürüme yükseltildi. | Bağımlılık taramasını yayın öncesi tekrarla. |
| A07 Kimlik doğrulama hataları | Hız sınırları, oturum süresi ve parola yenileme sonrası oturum silme mantığı mevcut. | Parola değişimi ve diğer cihaz oturumu denemesi — Manuel test bekleniyor. |
| A08 Yazılım/veri bütünlüğü | Girdiler Zod ile doğrulanır; AI yanıtındaki tutar doğrulanır; cron ve abonelik bağlantıları sır/imza ile korunur. | Uçtan uca kötü niyetli girdi denemeleri — Manuel test bekleniyor. |
| A09 Günlükleme/izleme | Kaynak kod taramasında `console` çağrısı veya kişisel/finansal veriyi yazan uygulama günlüğü bulunmadı. | Git geçmişi için gitleaks taraması — Manuel test bekleniyor. |
| A10 SSRF | İncelenen API yollarında kullanıcı girdisinden hedef URL türetimi görülmedi. | Dağıtım ağı ve egress kuralları — Manuel test bekleniyor. |

## Otomatik Kontrol Sonuçları

- [x] Server Action modülleri ve altı API yolu tarandı; kimlik doğrulama/tenant kapsamı veya açıkça belirtilmiş belirteç/cron istisnası eşleştirildi.
- [x] Üretim CSP ve temel güvenlik başlıkları için otomatik test eklendi.
- [x] Asistan API'sinde 16 KiB istek gövdesi sınırı; geçersiz JSON için sade 400 ve büyük gövde için 413 yanıtı eklendi.
- [x] Parola sıfırlama tamamlaması ve tekrar cron'u hız sınırına alındı.
- [x] Rate-limit sınırındaki izin verilen son denemeyi kapsayan test eklendi.
- [x] `npm audit`: 0 bilinen açık.
- [ ] Gitleaks ile Git geçmişi ve olası sır rotasyonu — (Manuel test bekleniyor).
- [ ] IDOR, XSS, CSRF, SQL enjeksiyonu ve prompt injection saldırı denemeleri — (Manuel test bekleniyor).
