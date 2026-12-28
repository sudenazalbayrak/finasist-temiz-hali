# FinAsist Yol Haritası (Roadmap)

Bu dosya yalnızca **içindekiler ve çalışma düzenidir**. Ayrıntılar her fazın kendi dosyasındadır (`faz-1.md` … `faz-21.md`). Bağlam şişmesini önlemek için yapay zekâ asistanına her sohbette **yalnızca `AGENTS.md` ve çalıştırılan faz dosyası** verilir.

- Teknolojiler ve sürümler: [`TEKNOLOJILER.md`](./TEKNOLOJILER.md)
- AI kural dosyaları: [`AGENTS.md`](../../AGENTS.md) ve [`.cursor/rules/`](../../.cursor/rules/)

## Dört Temel İlke (her fazda önceliklidir)

| Sıra | İlke | Kural dosyası |
|---|---|---|
| 1 | **Güvenlik** | `.cursor/rules/01-guvenlik.mdc` |
| 2 | **Performans ve Hız** | `.cursor/rules/02-performans.mdc` |
| 3 | **Kullanıcı Deneyimi (UX)** | `.cursor/rules/03-ux.mdc` |
| 4 | **Front-End Tasarım Kalitesi** | `.cursor/rules/04-frontend-tasarim.mdc` |

Çatışmada üstteki kazanır. Her faz dosyasında bu dört ilke için **faza özel** bir kontrol listesi vardır; işaretlenmeden faz bitmiş sayılmaz.

## Faz Listesi

| Faz | Ad | Proje modülü | Onay çizelgesi |
|---|---|---|---|
| [1](./faz-1.md) | Proje iskeleti, GitHub ve kalite araçları | Temel | A, C-e |
| [2](./faz-2.md) | Tasarım sistemi ve erişilebilir arayüz temeli | Temel | — |
| [3](./faz-3.md) | Veritabanı şeması ve geçişler (migration) | Temel | — |
| [4](./faz-4.md) | Kayıt, giriş ve güvenli oturum | 1. Kullanıcı ve hesap | — |
| [5](./faz-5.md) | Şifre sıfırlama, 2 adımlı doğrulama, profil ve KVKK | 1. Kullanıcı ve hesap | — |
| [6](./faz-6.md) | Kategoriler ve gelir-gider kaydı | 2. Gelir-gider ve işlem | — |
| [7](./faz-7.md) | İşlem listesi, arama, filtre ve tekrarlayan işlemler | 2. Gelir-gider ve işlem | — |
| [8](./faz-8.md) | Günlük / haftalık / aylık / yıllık özetler ve ana sayfa | 2. ve 7. modül | — |
| [9](./faz-9.md) | Borç ve taksit yönetimi | 5. Borç ve taksit | — |
| [10](./faz-10.md) | Ödeme takvimi ve hatırlatmalar | 5. Borç ve taksit | — |
| [11](./faz-11.md) | Bütçe limitleri ve tasarruf hedefleri | 4. Bütçe ve tasarruf | — |
| [12](./faz-12.md) | Yapay zekâ altyapısı ve otomatik kategorilendirme | 3. YZ harcama analizi | — |
| [13](./faz-13.md) | YZ harcama analizi ve içgörüler | 3. YZ harcama analizi | — |
| [14](./faz-14.md) | Finansal tahmin ve risk analizi | 6. Tahmin ve risk | — |
| [15](./faz-15.md) | Gelire göre tasarruf ve yatırım bilgilendirmesi | 4. Bütçe ve tasarruf | — |
| [16](./faz-16.md) | Raporlama, görselleştirme ve dışa aktarma | 7. Raporlama | — |
| [17](./faz-17.md) | Kişisel finans asistanı | 8. Kişisel finans asistanı | — |
| [18](./faz-18.md) | UX ve erişilebilirlik cilası (yaşlı kullanıcı testi) | Tümü | D-c |
| [19](./faz-19.md) | Güvenlik denetimi ve performans optimizasyonu | Tümü | D-c |
| [20](./faz-20.md) | Üretime hazırlık (build, `.env`, veritabanı geçişleri) | Yayın | E |
| [21](./faz-21.md) | Sunucuya yayın, SSL ve alan adı | Yayın | F |

> Fazlar **sırayla** çalıştırılır. Bir faz, önceki faz hatasız bitmeden başlatılmaz.

## Faz Çalıştırma Düzeni (her faz için aynı)

1. **Yeni sohbet aç** (bir faz = bir sohbet).
2. Asistana yalnızca `AGENTS.md` ve ilgili `faz-N.md` dosyasını ver (Cursor'da `@` ile ekle).
3. Şu istemi yaz:
   > `AGENTS.md` ve `faz-N.md` dosyalarını oku. Önce kısa bir plan çıkar, onayımı bekle. Sonra yalnızca bu fazın TODO maddelerini sırayla uygula, her maddeden sonra işaretle. Faz sonunda lint, typecheck, test ve build çalıştır; "4 İlke Kontrolü" ve "Uç Durum Testleri" bölümlerini tek tek doğrula.
4. `git checkout -b faz-N-kisa-ad` ile branch aç; küçük commit'lerle ilerle.
5. Sistemi yerelde çalıştır (`npm run dev`), faz dosyasındaki uç durumları elle dene.
6. Tüm kutular işaretlenince `main`'e birleştir ve GitHub'a push et.
7. Faz dosyasındaki "Faz Sonu Notu" bölümüne kısaca yaz: ne yapıldı, ne ertelendi, karşılaşılan sorunlar. (Danışmana gösterilecek kanıttır.)

## Genel İlerleme (TODO)

- [ ] Faz 1 — Proje iskeleti, GitHub ve kalite araçları
- [ ] Faz 2 — Tasarım sistemi ve erişilebilir arayüz temeli
- [ ] Faz 3 — Veritabanı şeması ve geçişler
- [ ] Faz 4 — Kayıt, giriş ve güvenli oturum
- [ ] Faz 5 — Şifre sıfırlama, 2FA, profil ve KVKK
- [ ] Faz 6 — Kategoriler ve gelir-gider kaydı
- [ ] Faz 7 — İşlem listesi, arama, filtre, tekrarlayan işlemler
- [ ] Faz 8 — Dönemsel özetler ve ana sayfa
- [ ] Faz 9 — Borç ve taksit yönetimi
- [ ] Faz 10 — Ödeme takvimi ve hatırlatmalar
- [ ] Faz 11 — Bütçe limitleri ve tasarruf hedefleri
- [ ] Faz 12 — YZ altyapısı ve otomatik kategorilendirme
- [ ] Faz 13 — YZ harcama analizi ve içgörüler
- [ ] Faz 14 — Tahmin ve risk analizi
- [ ] Faz 15 — Tasarruf ve yatırım bilgilendirmesi
- [ ] Faz 16 — Raporlama ve görselleştirme
- [ ] Faz 17 — Kişisel finans asistanı
- [ ] Faz 18 — UX ve erişilebilirlik cilası
- [ ] Faz 19 — Güvenlik ve performans denetimi
- [ ] Faz 20 — Üretime hazırlık
- [ ] Faz 21 — Yayın

## GitHub Düzeni

- Depo: **özel (private)** olarak başlar; teslimden önce danışmanla paylaşılır.
- Branch: `main` (kararlı) + her faz için `faz-N-kisa-ad`.
- Commit: `faz-N: ne yapıldı`. Her faz en az 5 anlamlı commit içerir (düzenli çalışmanın kanıtı).
- `.env` asla yüklenmez. `.env.example` yüklenir.
- Her faz sonu: `git tag faz-N-tamam`.

## Onay Çizelgesi Eşleşmesi (A–F)

| Aşama | Karşılığı |
|---|---|
| A — Proje dosyası | `README.md`, klasör yapısı, Faz 1 |
| B — Makale | `PROJE_MAKALESI.md` |
| C — Yol haritası | Bu klasör + `AGENTS.md` + `.cursor/rules/` |
| D — Fazların çalıştırılması | Faz 1–19 (ayrı sohbetler, yerel test) |
| E — Yayına hazırlık | Faz 20 |
| F — Canlı yayın | Faz 21 |
