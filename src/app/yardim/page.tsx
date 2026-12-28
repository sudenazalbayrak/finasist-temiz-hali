import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Yardım' };

const faqs = [
  {
    question: 'Gelir veya gider nasıl eklerim?',
    answer: 'Ana ekrandaki “Ekle” düğmesine veya İşlemler menüsüne gidin. Gelir veya gider seçin, tutarı ve tarihi yazın, sonra kaydedin.',
  },
  {
    question: 'Yaklaşan ödemelerimi nereden görürüm?',
    answer: 'Ödemeler menüsünden ödeme takviminizi açın. Ödeme tarihleri ve taksitler burada listelenir.',
  },
  {
    question: 'Yazıyı büyütebilir miyim?',
    answer: 'Sol menüdeki Görünüm bölümünden veya Hesap > Erişilebilirlik sayfasından Büyük veya Çok büyük seçeneğini seçebilirsiniz.',
  },
  {
    question: 'Yanlışlıkla işlemi sildiysem ne olur?',
    answer: 'Silme işleminden sonra kısa süreli Geri al düğmesi görünür. İşlemi geri almak için düğmeye basın.',
  },
];

export default function HelpPage() {
  return (
    <main id="icerik" className="help-page">
      <header className="help-page__header">
        <p className="welcome__eyebrow">Kolay yardım</p>
        <h1>Sık sorulan sorular</h1>
        <p>FinAsist’i kullanırken en sık gereken adımlar burada.</p>
      </header>
      <section className="help-page__faq" aria-label="Sık sorulan sorular">
        {faqs.map((faq, index) => (
          <details key={faq.question}>
            <summary>
              <span className="help-page__number" aria-hidden="true">{index + 1}</span>
              {faq.question}
            </summary>
            <p>{faq.answer}</p>
          </details>
        ))}
      </section>
      <Link className="button" href="/">
        Ana sayfaya dön
      </Link>
    </main>
  );
}
