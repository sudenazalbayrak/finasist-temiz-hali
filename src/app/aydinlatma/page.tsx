import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Kişisel veriler hakkında aydınlatma' };

export default function NoticePage() {
  return (
    <main id="icerik" className="privacy-page">
      <article className="privacy-card">
        <p className="auth-card__eyebrow">FinAsist • 19 Aralık 2026</p>
        <h1>Kişisel veriler hakkında aydınlatma</h1>
        <p>
          Bu metin, FinAsist hesabınızı kullandığınızda hangi bilgilerin işlendiğini sade bir dille açıklar.
          Hizmet yayımlanmadan önce veri sorumlusunun unvanı ve başvuru adresi burada belirtilmelidir;
          bu bilgiler proje içinde henüz tanımlı değildir.
        </p>

        <section aria-labelledby="notice-data">
          <h2 id="notice-data">Hangi bilgiler kullanılır?</h2>
          <p>
            Hesap için adınız ve e-posta adresiniz; güvenlik için şifre özeti, oturum bilgisi ve güvenlik
            olayları; uygulama kullanıldığında ise kendi hesabınıza eklediğiniz gelir, gider, borç, taksit,
            bütçe, hedef, hatırlatma ve asistan konuşmaları işlenir. İsteğe bağlı iki adımlı doğrulama
            açıldığında, gizli anahtarınız şifrelenmiş; yedek kodlarınız özetlenmiş biçimde saklanır.
          </p>
        </section>

        <section aria-labelledby="notice-purpose">
          <h2 id="notice-purpose">Neden ve ne kadar süreyle kullanılır?</h2>
          <p>
            Bilgiler hesabınızı açmak, oturumunuzu korumak, seçtiğiniz özellikleri sunmak ve güvenlik
            olaylarını incelemek için kullanılır. Hesabınızı kullanırken bilgiler hesabınıza bağlı kalır.
            Hesabınızı sildiğinizde uygulama kayıtları ve açık oturumlarınız silinir. Yedeklerin saklama
            süresi ve varsa yasal saklama yükümlülükleri hizmet yayımlanmadan önce açıklanmalıdır.
          </p>
        </section>

        <section aria-labelledby="notice-security">
          <h2 id="notice-security">Bilgiler nasıl korunur?</h2>
          <p>
            Şifreniz geri döndürülemeyen bir özet olarak saklanır. Oturum çerezinin kendisi yerine özeti
            tutulur. İki adımlı doğrulama anahtarı veritabanında şifrelenir. Finans kayıtları yalnızca
            hesabınıza göre aranır. E-posta gönderiminde kullandığımız barındırma ve e-posta sağlayıcıları
            bilgileri hizmeti sunmak için işleyebilir; sağlayıcıların ve veri bölgelerinin adları yayımdan
            önce eklenmelidir.
          </p>
        </section>

        <section aria-labelledby="notice-rights">
          <h2 id="notice-rights">Bilgileriniz üzerindeki kontroller</h2>
          <p>
            Hesap ayarlarından profil bilgilerinizi değiştirebilir, verilerinizin JSON kopyasını
            indirebilir veya hesabınızı ve ilişkili kayıtları silebilirsiniz. Kişisel verilerle ilgili
            diğer başvurular için veri sorumlusunun kimliği ve iletişim adresi kesinleştiğinde bu metin
            güncellenecektir.
          </p>
        </section>

        <p className="auth-form__footnote">
          <Link href="/hesap">Hesap ayarlarına dön</Link> · <Link href="/gizlilik">Gizlilik ve açık rıza</Link>
        </p>
      </article>
    </main>
  );
}
