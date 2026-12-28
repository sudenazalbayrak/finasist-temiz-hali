'use client';

import { useMemo, useState, useTransition, type FormEvent } from 'react';
import { CalendarDays, Settings } from 'lucide-react';
import { Button, Card, EmptyState, Field, Modal, Toast } from '@/components/ui';
import { formatCurrency } from '@/components/currency-input';
import { istanbulTarihAnahtari, istanbulTarihParcalari } from '@/lib/donem';
import { markPaymentPaid, savePaymentPreferences } from '@/server/payment-actions';

export type PaymentItem = {
  id: string;
  title: string;
  amount: number;
  dueDate: string;
  kind: 'TAKSIT' | 'TEKRARLAYAN';
  paid: boolean;
  automatic?: boolean;
};

export function PaymentCalendar({
  initialPayments,
  preferences,
}: {
  initialPayments: PaymentItem[];
  preferences: { inApp: boolean; email: boolean; reminderDays: number[]; quietStart: string | null; quietEnd: string | null };
}) {
  const [month, setMonth] = useState(() => {
    const { year, month: monthValue } = istanbulTarihParcalari();
    return new Date(Date.UTC(year, monthValue - 1, 1));
  });
  const [payments, setPayments] = useState(initialPayments);
  const [view, setView] = useState<'LİSTE' | 'TAKVİM'>('LİSTE');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [inApp, setInApp] = useState(preferences.inApp);
  const [email, setEmail] = useState(preferences.email);
  const [days, setDays] = useState(preferences.reminderDays);
  const [quietStart, setQuietStart] = useState(preferences.quietStart ?? '');
  const [quietEnd, setQuietEnd] = useState(preferences.quietEnd ?? '');
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'danger' } | null>(null);
  const [isPending, startTransition] = useTransition();
  const [nowKey] = useState(() => istanbulTarihAnahtari());

  const monthPayments = useMemo(() => payments.filter((item) => {
    const date = new Date(item.dueDate);
    return date.getUTCFullYear() === month.getUTCFullYear() && date.getUTCMonth() === month.getUTCMonth();
  }), [payments, month]);

  function markPaid(item: PaymentItem) {
    startTransition(async () => {
      const result = await markPaymentPaid(item.kind, item.id, item.dueDate);
      setToast({ message: result.message, tone: result.ok ? 'success' : 'danger' });
      if (result.ok) {
        setPayments((current) => current.map((payment) =>
          payment.id === item.id && payment.kind === item.kind && payment.dueDate === item.dueDate
            ? { ...payment, paid: true }
            : payment,
        ));
      }
    });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await savePaymentPreferences({
        inApp,
        email,
        reminderDays: days,
        quietStart: quietStart || null,
        quietEnd: quietEnd || null,
      });
      setToast({ message: result.message, tone: result.ok ? 'success' : 'danger' });
      if (result.ok) setSettingsOpen(false);
    });
  }

  const sorted = [...payments].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const nowKeyValue = new Date(`${nowKey}T12:00:00Z`);
  const weekEndKey = new Date(nowKeyValue.getTime() + 7 * 86_400_000).toISOString().slice(0, 10);
  const sections = [
    { label: 'Bu hafta', items: sorted.filter((item) => item.dueDate >= nowKey && item.dueDate <= weekEndKey && !item.paid) },
    { label: 'Bu ay', items: sorted.filter((item) => item.dueDate.slice(0, 7) === nowKey.slice(0, 7) && (item.paid || item.dueDate >= nowKey)) },
    { label: 'Sonraki', items: sorted.filter((item) => item.dueDate > nowKey.slice(0, 7) + '-31' && !item.paid) },
  ];

  return (
    <div className="payments-page__content">
      <header className="payments-header"><div><p className="payments-header__eyebrow">Ödemeler</p><h1>Ödeme takvimi</h1></div><Button variant="secondary" onClick={() => setSettingsOpen(true)}><Settings size={18} /> Hatırlatma ayarları</Button></header>
      <div className="payment-view-tabs" aria-label="Görünüm">
        {(['LİSTE', 'TAKVİM'] as const).map((item) => <Button key={item} variant={view === item ? 'primary' : 'secondary'} onClick={() => setView(item)}>{item === 'LİSTE' ? 'Liste' : 'Aylık takvim'}</Button>)}
      </div>
      {view === 'LİSTE' ? (
        <div className="payment-sections">
          {sections.map((section) => (
            <section className="card payment-section" key={section.label}>
              <h2>{section.label}</h2>
              {section.items.length === 0 ? <p className="summary-empty">Bu bölümde ödeme yok.</p> : (
                <ul className="payment-list">{section.items.map((item) => <li key={`${item.id}:${item.dueDate}`}>
                  <div><strong>{item.title}</strong><small>{new Date(`${item.dueDate}T12:00:00Z`).toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric', month: 'long' })}</small></div>
                  <div className="payment-list__actions">
                    <strong>{formatCurrency(item.amount)}</strong>
                    {item.paid ? <span className="badge badge--success">{item.automatic ? 'Otomatik düşüldü / Ödendi' : 'Ödendi'}</span> : <Button onClick={() => markPaid(item)} disabled={isPending}>Ödendi</Button>}
                  </div>
                </li>)}</ul>
              )}
            </section>
          ))}
        </div>
      ) : (
        <Card className="payment-calendar-card">
          <div className="payment-calendar__header"><Button variant="secondary" onClick={() => setMonth(new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() - 1, 1)))}>←</Button><strong>{month.toLocaleDateString('tr-TR', { timeZone: 'UTC', month: 'long', year: 'numeric' })}</strong><Button variant="secondary" onClick={() => setMonth(new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 1)))}>→</Button></div>
          {monthPayments.length === 0 ? <EmptyState title="Bu ay ödeme yok" description="Takvimde görüntülenecek ödeme bulunmuyor." /> : (
            <ul className="payment-calendar__list">{monthPayments.map((item) => <li key={`${item.id}:${item.dueDate}`}><CalendarDays size={18} /><span><strong>{item.title}</strong><small>{new Date(`${item.dueDate}T12:00:00Z`).toLocaleDateString('tr-TR', { timeZone: 'Europe/Istanbul', day: 'numeric' })}</small></span><strong>{formatCurrency(item.amount)}</strong>{item.paid ? <span className="badge badge--success">{item.automatic ? 'Otomatik düşüldü / Ödendi' : 'Ödendi'}</span> : <Button onClick={() => markPaid(item)} disabled={isPending}>Ödendi</Button>}</li>)}</ul>
          )}
        </Card>
      )}
      <Modal open={settingsOpen} title="Hatırlatma ayarları" onClose={() => setSettingsOpen(false)}>
        <form onSubmit={submit} className="form-grid">
          <fieldset><legend>Kaç gün önce</legend><div className="check-grid">{[7, 3, 1, 0].map((day) => <label key={day}><input type="checkbox" checked={days.includes(day)} onChange={(event) => setDays((current) => event.target.checked ? [...current, day] : current.filter((item) => item !== day))} /> {day === 0 ? 'Vade günü' : `${day} gün önce`}</label>)}</div></fieldset>
          <label className="field-row"><input type="checkbox" checked={inApp} onChange={(event) => setInApp(event.target.checked)} /> Uygulama içi bildirim</label>
          <label className="field-row"><input type="checkbox" checked={email} onChange={(event) => setEmail(event.target.checked)} /> E-posta bildirimi</label>
          <div className="form-grid form-grid--two"><Field id="quiet-start" label="Sessiz başlangıç"><input id="quiet-start" type="time" value={quietStart} onChange={(event) => setQuietStart(event.target.value)} /></Field><Field id="quiet-end" label="Sessiz bitiş"><input id="quiet-end" type="time" value={quietEnd} onChange={(event) => setQuietEnd(event.target.value)} /></Field></div>
          <div className="form-actions"><Button type="button" variant="secondary" onClick={() => setSettingsOpen(false)}>İptal</Button><Button type="submit" disabled={isPending}>Kaydet</Button></div>
        </form>
      </Modal>
      {toast ? <Toast message={toast.message} tone={toast.tone} /> : null}
    </div>
  );
}
