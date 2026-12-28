'use client';

import { useRef, useState, useTransition, type FormEvent } from 'react';
import {
  CalendarClock,
  Check,
  CircleDollarSign,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { Button, Card, EmptyState, Field, Modal, Select, Textarea, Toast } from '@/components/ui';
import { CurrencyInput, formatCurrency } from '@/components/currency-input';
import {
  closeDebt,
  deleteDebt,
  saveDebt,
  setInstallmentPaid,
  type DebtActionResult,
} from '@/server/debt-actions';
import { getDebtProgress, getOverdueDays } from '@/lib/debt-calculations';

type DebtType =
  | 'ALACAK'
  | 'BORC'
  | 'KREDI_KARTI'
  | 'TUKETICI_KREDISI'
  | 'TAKSITLI_ALISVERIS'
  | 'KISISEL_BORC'
  | 'DIGER';
type DebtStatus = 'ACIK' | 'ODENDI' | 'IPTAL';

type Installment = { id: string; amount: number; dueDate: string; paidAt: string | null };
type Debt = {
  id: string;
  name: string;
  type: DebtType;
  principal: number;
  outstanding: number;
  creditor: string | null;
  dueDate: string | null;
  installmentCount: number;
  monthlyAmount: number;
  interestRate: number | null;
  restructuringNote: string | null;
  note: string | null;
  status: DebtStatus;
  installments: Installment[];
};

const debtTypeLabels: Record<DebtType, string> = {
  ALACAK: 'Alacak',
  BORC: 'Borç',
  KREDI_KARTI: 'Kredi kartı',
  TUKETICI_KREDISI: 'Tüketici kredisi',
  TAKSITLI_ALISVERIS: 'Taksitli alışveriş',
  KISISEL_BORC: 'Kişisel borç',
  DIGER: 'Diğer',
};

function todayValue() {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
}

function overdueText(dueDate: string) {
  const days = getOverdueDays(dueDate);
  return days > 0 ? `${days} gün gecikti` : 'Bugün';
}

export function DebtManager({
  initialDebts,
  summary,
}: {
  initialDebts: Debt[];
  summary: {
    remaining: number;
    monthlyDue: number;
    monthlyPaid: number;
    overdueCount: number;
    debtRatio: number;
  };
}) {
  const [debts] = useState(initialDebts);
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Debt | null>(null);
  const [name, setName] = useState('');
  const [type, setType] = useState<DebtType>('TUKETICI_KREDISI');
  const [creditor, setCreditor] = useState('');
  const [principal, setPrincipal] = useState(0);
  const [installmentCount, setInstallmentCount] = useState(1);
  const [monthlyAmount, setMonthlyAmount] = useState(0);
  const [firstDueDate, setFirstDueDate] = useState(todayValue());
  const [interestRate, setInterestRate] = useState('');
  const [note, setNote] = useState('');
  const [restructuringNote, setRestructuringNote] = useState('');
  const [createExpense, setCreateExpense] = useState(true);
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'danger' } | null>(null);
  const [isPending, startTransition] = useTransition();
  const idempotencyKeyRef = useRef<string | null>(null);

  function resetForm() {
    setEditing(null);
    setName('');
    setType('TUKETICI_KREDISI');
    setCreditor('');
    setPrincipal(0);
    setInstallmentCount(1);
    setMonthlyAmount(0);
    setFirstDueDate(todayValue());
    setInterestRate('');
    setNote('');
    setRestructuringNote('');
    setErrors({});
  }

  function startEdit(debt: Debt) {
    idempotencyKeyRef.current = null;
    setEditing(debt);
    setName(debt.name);
    setType(debt.type);
    setCreditor(debt.creditor ?? '');
    setPrincipal(debt.principal);
    setInstallmentCount(debt.installmentCount || debt.installments.length || 1);
    setMonthlyAmount(debt.monthlyAmount);
    setFirstDueDate(debt.dueDate ?? todayValue());
    setInterestRate(debt.interestRate?.toString() ?? '');
    setNote(debt.note ?? '');
    setRestructuringNote(debt.restructuringNote ?? '');
    setErrors({});
    setOpen(true);
  }

  function showResult(result: DebtActionResult) {
    setErrors(result.fieldErrors ?? {});
    setToast({ message: result.message, tone: result.ok ? 'success' : 'danger' });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await saveDebt({
        id: editing?.id,
        idempotencyKey: editing ? undefined : (idempotencyKeyRef.current ??= crypto.randomUUID()),
        name,
        type,
        creditor: creditor || undefined,
        principal,
        installmentCount,
        monthlyAmount,
        firstDueDate,
        interestRate: interestRate ? Number(interestRate) : undefined,
        note: note || undefined,
        restructuringNote: restructuringNote || undefined,
      });
      showResult(result);
      if (result.ok) {
        setOpen(false);
        idempotencyKeyRef.current = null;
        resetForm();
      }
    });
  }

  function togglePaid(debtId: string, installmentId: string) {
    startTransition(async () => {
      const result = await setInstallmentPaid(debtId, installmentId, createExpense);
      showResult(result);
    });
  }

  function remove(debtId: string) {
    if (!window.confirm('Bu borç ve tüm taksitleri silinsin mi?')) return;
    startTransition(async () => showResult(await deleteDebt(debtId)));
  }

  function close(debtId: string) {
    if (!window.confirm('Borç erken ödeme ile kapatılsın mı?')) return;
    startTransition(async () => showResult(await closeDebt(debtId)));
  }

  return (
    <div className="debts-page__content">
      <header className="debts-header">
        <div>
          <p className="debts-header__eyebrow">Borç ve taksitler</p>
          <h1>Borçlarım</h1>
        </div>
        <Button
          onClick={() => {
            resetForm();
            idempotencyKeyRef.current = crypto.randomUUID();
            setOpen(true);
          }}
        >
          <Plus size={18} /> Borç ekle
        </Button>
      </header>

      <section className="debt-summary-cards" aria-label="Borç özeti">
        <Card className="debt-summary-card">
          <span>Toplam kalan borç</span>
          <strong>{formatCurrency(summary.remaining)}</strong>
        </Card>
        <Card className="debt-summary-card">
          <span>Bu ay ödenecek</span>
          <strong>{formatCurrency(summary.monthlyDue)}</strong>
        </Card>
        <Card className="debt-summary-card">
          <span>Bu ay ödenen</span>
          <strong>{formatCurrency(summary.monthlyPaid)}</strong>
        </Card>
        <Card className="debt-summary-card">
          <span>Geciken taksit</span>
          <strong>{summary.overdueCount}</strong>
        </Card>
        <Card className="debt-summary-card">
          <span>Gelir/borç oranı</span>
          <strong>%{summary.debtRatio}</strong>
        </Card>
      </section>

      {debts.length === 0 ? (
        <Card>
          <EmptyState
            title="Henüz borç kaydı yok"
            description="İlk borcunuzu ekleyerek taksit planını oluşturabilirsiniz."
          />
        </Card>
      ) : (
        <div className="debt-grid">
          {debts.map((debt) => {
            const paidCount = debt.installments.filter((item) => item.paidAt).length;
            const remainingCount = debt.installments.length - paidCount;
            const progress = getDebtProgress(debt.installments.length, paidCount);
            const next = debt.installments.find((item) => !item.paidAt);
            return (
              <Card key={debt.id} className="debt-card">
                <div className="debt-card__header">
                  <div>
                    <span className="debt-card__type">{debtTypeLabels[debt.type]}</span>
                    <h2>{debt.name}</h2>
                    {debt.creditor ? <p>{debt.creditor}</p> : null}
                  </div>
                  <span
                    className={`badge badge--${debt.status === 'ODENDI' ? 'success' : 'neutral'}`}
                  >
                    {debt.status === 'ODENDI' ? 'Kapandı' : 'Açık'}
                  </span>
                </div>
                <dl className="debt-card__stats">
                  <div>
                    <dt>Kalan</dt>
                    <dd>{formatCurrency(debt.outstanding)}</dd>
                  </div>
                  <div>
                    <dt>Kalan taksit</dt>
                    <dd>{remainingCount}</dd>
                  </div>
                  <div>
                    <dt>Sonraki vade</dt>
                    <dd>
                      {next
                        ? new Date(`${next.dueDate}T12:00:00`).toLocaleDateString('tr-TR')
                        : '—'}
                    </dd>
                  </div>
                </dl>
                <div className="debt-progress" aria-label={`İlerleme: %${progress}`}>
                  <span style={{ width: `${progress}%` }} />
                </div>
                <div className="debt-progress__label">
                  <span>Ödeme ilerlemesi</span>
                  <strong>%{progress}</strong>
                </div>
                {debt.interestRate !== null ? (
                  <p className="debt-note">Tahmini faiz oranı: %{debt.interestRate}</p>
                ) : null}
                {debt.restructuringNote ? (
                  <p className="debt-note">Yapılandırma: {debt.restructuringNote}</p>
                ) : null}
                {debt.note ? <p className="debt-note">{debt.note}</p> : null}

                <div className="installment-list">
                  {debt.installments.map((item) => {
                    const overdue = !item.paidAt && item.dueDate < todayValue();
                    return (
                      <div
                        key={item.id}
                        className={`installment-row${overdue ? ' installment-row--overdue' : ''}`}
                      >
                        <div>
                          <strong>{formatCurrency(item.amount)}</strong>
                          <small>
                            {new Date(`${item.dueDate}T12:00:00`).toLocaleDateString('tr-TR')}
                          </small>
                          {overdue ? (
                            <small className="overdue-label">
                              <CalendarClock size={14} /> {overdueText(item.dueDate)}
                            </small>
                          ) : null}
                        </div>
                        <Button
                          variant={item.paidAt ? 'secondary' : 'primary'}
                          onClick={() => togglePaid(debt.id, item.id)}
                          disabled={isPending}
                          aria-label={
                            item.paidAt ? 'Ödendi işaretini geri al' : 'Ödendi olarak işaretle'
                          }
                        >
                          {item.paidAt ? <RotateCcw size={16} /> : <Check size={16} />}
                          {item.paidAt ? 'Geri al' : 'Ödendi'}
                        </Button>
                      </div>
                    );
                  })}
                </div>

                <div className="debt-card__actions">
                  <Button variant="secondary" onClick={() => startEdit(debt)}>
                    <Pencil size={16} /> Düzenle
                  </Button>
                  {debt.status !== 'ODENDI' ? (
                    <Button variant="secondary" onClick={() => close(debt.id)}>
                      <CircleDollarSign size={16} /> Borcu kapat
                    </Button>
                  ) : null}
                  <Button variant="danger" onClick={() => remove(debt.id)}>
                    <Trash2 size={16} /> Sil
                  </Button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <Modal
        open={open}
        title={editing ? 'Borcu düzenle' : 'Yeni borç'}
        description="Taksit sayısı ve ilk vade tarihinize göre ödeme planı oluşturulur."
        onClose={() => setOpen(false)}
      >
        <form className="debt-form" onSubmit={submit}>
          <div className="debt-form__grid">
            <Field label="Borç adı" id="debt-name" error={errors.name?.[0]}>
              <input
                id="debt-name"
                className="field-control"
                value={name}
                onChange={(event) => setName(event.target.value)}
              />
            </Field>
            <Field label="Borç türü" id="debt-type" error={errors.type?.[0]}>
              <Select
                id="debt-type"
                value={type}
                onChange={(event) => setType(event.target.value as DebtType)}
              >
                {Object.entries(debtTypeLabels).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Alacaklı (isteğe bağlı)" id="debt-creditor" error={errors.creditor?.[0]}>
              <input
                id="debt-creditor"
                className="field-control"
                value={creditor}
                onChange={(event) => setCreditor(event.target.value)}
              />
            </Field>
            <Field label="Toplam tutar" id="debt-principal" error={errors.principal?.[0]}>
              <CurrencyInput id="debt-principal" value={principal} onChange={setPrincipal} />
            </Field>
            <Field label="Taksit sayısı" id="debt-count" error={errors.installmentCount?.[0]}>
              <input
                id="debt-count"
                className="field-control"
                type="number"
                min={1}
                max={120}
                value={installmentCount}
                onChange={(event) => setInstallmentCount(Number(event.target.value))}
              />
            </Field>
            <Field label="Aylık taksit (bilgi)" id="debt-monthly" error={errors.monthlyAmount?.[0]}>
              <CurrencyInput id="debt-monthly" value={monthlyAmount} onChange={setMonthlyAmount} />
            </Field>
            <Field label="İlk vade tarihi" id="debt-first-date" error={errors.firstDueDate?.[0]}>
              <input
                id="debt-first-date"
                className="field-control"
                type="date"
                value={firstDueDate}
                onChange={(event) => setFirstDueDate(event.target.value)}
              />
            </Field>
            <Field
              label="Tahmini faiz (%)"
              id="debt-interest"
              hint="Bilgilendirme amaçlıdır; kesin banka hesabı gibi sunulmaz."
              error={errors.interestRate?.[0]}
            >
              <input
                id="debt-interest"
                className="field-control"
                type="number"
                min={0}
                max={1000}
                step={0.01}
                value={interestRate}
                onChange={(event) => setInterestRate(event.target.value)}
              />
            </Field>
          </div>
          <Field label="Not" id="debt-note" error={errors.note?.[0]}>
            <Textarea
              id="debt-note"
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
          </Field>
          <Field
            label="Borç yapılandırma notu"
            id="debt-restructuring"
            error={errors.restructuringNote?.[0]}
          >
            <Textarea
              id="debt-restructuring"
              value={restructuringNote}
              onChange={(event) => setRestructuringNote(event.target.value)}
            />
          </Field>
          <label className="debt-expense-check">
            <input
              type="checkbox"
              checked={createExpense}
              onChange={(event) => setCreateExpense(event.target.checked)}
            />{' '}
            Ödendi işaretinde otomatik gider oluştur (Borç/Taksit)
          </label>
          <div className="debt-form__actions">
            <Button variant="secondary" onClick={() => setOpen(false)}>
              İptal
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? 'Kaydediliyor…' : 'Kaydet'}
            </Button>
          </div>
        </form>
      </Modal>
      {toast ? <Toast message={toast.message} tone={toast.tone} /> : null}
    </div>
  );
}
