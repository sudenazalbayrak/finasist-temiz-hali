'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { AlertTriangle, BookOpen, ShieldCheck } from 'lucide-react';
import { Card, Button } from '@/components/ui';
import { formatKurus } from '@/lib/savings-guidance';
import {
  getSavingsGuidance,
  type SavingsGuidanceView,
} from '@/server/savings-guidance-actions';

const questions = [
  { title: 'Geçici para kaybı yaşayınca ne tercih edersiniz?', options: ['Harcamamı azaltırım', 'Güvenli ölçüde beklerim', 'Uzun vadeli fırsatlara odaklanırım'] },
  { title: 'Acil ihtiyaç için birikime ne kadar süre erişmeli?', options: ['Hemen', 'Birkaç hafta içinde', 'Uzun vadede'] },
  { title: 'Değer dalgalanması karşısındaki rahatlık düzeyiniz?', options: ['Düşük', 'Orta', 'Yüksek'] },
  { title: 'Yatırım süreniz ne kadar?', options: ['1 yıldan kısa', '1-5 yıl', '5 yıldan uzun'] },
  { title: 'Ana hedefiniz nedir?', options: ['Parayı korumak', 'Dengeli büyüme', 'Uzun vadeli büyüme'] },
];

const dictionary = [
  ['Mevduat', 'Bankaya yatırılan paranın belli koşullarla tutulmasıdır. Kaldırdığı risk ve getiri koşulları kurum ve sözleşmeye göre değişebilir.'],
  ['Altın', 'Fiyatı dalgalanabilen, değer saklama veya çeşitlendirme amacıyla kullanılan varlıktır. Getiri garantisi yoktur.'],
  ['Döviz', 'Farklı para birimleriyle işlem yapmaktır. Kur dalgalanması hem kazanç hem kayıp doğurabilir.'],
  ['Fon', 'Birden fazla varlığın profesyonel şekilde yönetildiği yatırım aracıdır. Ana para korunmaz; ücret ve riskleri incelenmelidir.'],
  ['Hisse', 'Bir şirketin mülkiyetindeki paydır. Fiyatlar dalgalanır ve belirli bir kazanç garantisi yoktur.'],
  ['BES', 'Uzun vadeli bireysel emeklilik planıdır. Vergi, ücret, süre ve sözleşme koşullarını incelemek gerekir.'],
];

export function SavingsGuidanceManager({
  initialGuidance,
}: {
  initialGuidance: SavingsGuidanceView;
}) {
  const [guidance, setGuidance] = useState(initialGuidance);
  const [answers, setAnswers] = useState([1, 1, 1, 1, 1]);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const next = await getSavingsGuidance({ answers });
      setGuidance(next);
    });
  }

  return (
    <section className="savings-guidance" aria-labelledby="savings-guidance-title">
      <div className="budget-section__heading">
        <div>
          <p className="budget-section-eyebrow">Gelire göre genel plan</p>
          <h2 id="savings-guidance-title">Tasarruf ve yatırım bilgilendirmesi</h2>
        </div>
        <ShieldCheck aria-hidden="true" />
      </div>

      <aside className="investment-warning" role="note">
        <AlertTriangle size={20} aria-hidden="true" />
        <p>{guidance.warning}</p>
      </aside>

      <div className="savings-health-grid">
        <Card className="savings-health-card">
          <p>Tasarruf oranı</p>
          <strong>%{guidance.metrics.savingsRate}</strong>
        </Card>
        <Card className="savings-health-card">
          <p>Acil durum fonu</p>
          <strong>{guidance.metrics.emergencyFundMonths.toFixed(1)} ay</strong>
          <span>Mevcut birikime göre</span>
        </Card>
        <Card className="savings-health-card">
          <p>Borç yükü</p>
          <strong>%{guidance.metrics.debtLoad}</strong>
          <span>{formatKurus(guidance.snapshot.outstandingDebt)} açık borç</span>
        </Card>
      </div>

      <Card className="guidance-summary">
        <p className="budget-section-eyebrow">{guidance.profile.charAt(0).toUpperCase() + guidance.profile.slice(1)} profil</p>
        <h3>Genel değerlendirme</h3>
        <p>{guidance.guidance.summary}</p>
        <strong>Aylık güvenli ayırma payı: {formatKurus(guidance.guidance.availableAmount)}</strong>
        <ol>
          {guidance.guidance.priority.map((item) => <li key={item}>{item}</li>)}
        </ol>
      </Card>

      <Card className="risk-quiz">
        <h3>Risk profiliniz</h3>
        <p>5 kısa soruyu yanıtlayın. Sorular atlanabilir; yanıtlanmadığında temkinli varsayılanı kullanılır.</p>
        <form onSubmit={handleSubmit}>
          <div className="risk-quiz__questions">
            {questions.map((question, index) => (
              <fieldset key={question.title}>
                <legend>{index + 1}. {question.title}</legend>
                <div className="risk-options">
                  {question.options.map((option, optionIndex) => (
                    <label key={option}>
                      <input
                        type="radio"
                        name={`risk-${index}`}
                        value={optionIndex + 1}
                        checked={answers[index] === optionIndex + 1}
                        onChange={() => setAnswers((current) => current.map((answer, answerIndex) =>
                          answerIndex === index ? optionIndex + 1 : answer,
                        ))}
                      />
                      <span>{option}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
          <div className="modal-actions">
            <Button type="button" variant="secondary" onClick={() => {
              setAnswers([1, 1, 1, 1, 1]);
              startTransition(async () => {
                setGuidance(await getSavingsGuidance({ answers: [1, 1, 1, 1, 1] }));
              });
            }}>Atla / Temkinli</Button>
            <Button type="submit" disabled={isPending}>{isPending ? 'Değerlendiriliyor...' : 'Profili değerlendir'}</Button>
          </div>
        </form>
      </Card>

      <div className="investment-dictionary">
        <div className="investment-dictionary__heading">
          <BookOpen size={20} aria-hidden="true" />
          <h3>Eğitici yatırım sözlüğü</h3>
        </div>
        <div className="dictionary-grid">
          {dictionary.map(([name, description]) => (
            <Card className="dictionary-card" key={name}>
              <h4>{name}</h4>
              <p>{description}</p>
            </Card>
          ))}
        </div>
      </div>
    </section>
  );
}
