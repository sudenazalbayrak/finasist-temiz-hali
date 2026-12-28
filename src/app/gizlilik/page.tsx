import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Gizlilik ve kişisel veriler' };

export default function PrivacyPage() {
  return (
    <main id="icerik" className="privacy-page">
      <article className="privacy-card">
        <p className="auth-card__eyebrow">FinAsist • 18 Aralık 2026</p>
        <h1>Gizlilik ve kişisel veriler</h1>
        <p>
          Bu metin, FinAsist hesap ve oturum akışının hangi bilgileri kullandığını açıklar. Ürünün
          işletmecisinin unvanı ve başvuru iletişim bilgileri proje kapsamında henüz tanımlanmadı;
          hizmet yayımlanmadan önce bu bilgiler eklenmelidir.
        </p>

        <section id="aydinlatma" aria-labelledby="notice-heading">
          <h2 id="notice-heading">Aydınlatma metni</h2>
          <p>
            Hesap açarken adınız ve e-posta adresiniz alınır. Şifreniz geri döndürülemeyen bir özet
            olarak saklanır. Oturum açtığınızda tarayıcınıza erişime kapalı bir oturum çerezi verilir;
            veritabanında çerezin kendisi değil, özeti saklanır.
          </p>
          <p>
            Bu bilgiler hesabı oluşturmak, girişinizi doğrulamak, oturumu güvenli tutmak ve güvenlik
            olaylarını incelemek için kullanılır. Güvenlik kayıtlarında şifre, oturum anahtarı ve
            e-posta adresi tutulmaz. Barındırma ve veritabanı hizmeti veren sağlayıcılar altyapıyı
            sağlamak için verileri işleyebilir. Gerçek sağlayıcılar, veri bölgesi ve aktarım bilgisi
            hizmet yayımlanmadan önce bu metne eklenmelidir.
          </p>
          <p>
            Hesap bilgileri hesap açık kaldığı sürece saklanır. Hesap kapatma ve yasal saklama
            süreleri için işletmeci tarafından uygulanacak yöntem yayımdan önce açıklanmalıdır.
            Kişisel verilerinizle ilgili başvuru için işletmeci iletişim kanalı henüz
            tanımlanmamıştır; bu kanal yayımdan önce eklenmelidir.
          </p>
          <p>
            Bilgilerinizin işlenmesi hakkında bilgi alma, düzeltme ve silme talepleri dâhil kanuni
            haklarınızı kullanmak için veri sorumlusuna başvurabilirsiniz. Veri sorumlusunun kimliği
            ve başvuru adresi kesinleştiğinde bu bölüm güncellenecektir.
          </p>
        </section>

        <section id="acik-riza" aria-labelledby="consent-heading">
          <h2 id="consent-heading">Açık rıza metni</h2>
          <p>
            İsteğe bağlı seçim kutusunu işaretlerseniz, ileride FinAsist içinde sunulacak özet ve
            önerileri hazırlamak amacıyla gelir, gider, borç ve bütçe bilgilerinizin işlenmesine açık
            rıza vermiş olursunuz. Bu seçim hesap oluşturmak için gerekli değildir. Rıza tercihiniz
            ve metin sürümü kaydedilir; ilgili finans özellikleri açılmadan önce rıza tercihinizi
            değiştirebileceğiniz bir hesap ayarı eklenmelidir.
          </p>
        </section>

        <p className="auth-form__footnote">
          <Link href="/aydinlatma">Aydınlatma metnini okuyun</Link> ·{' '}
          <Link href="/kayit">Hesap oluşturma sayfasına dön</Link>
        </p>
      </article>
    </main>
  );
}
