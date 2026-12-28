'use client';

import { useRef, useState, useTransition, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, CheckCircle2, PiggyBank, Plus, Trash2, TrendingDown } from 'lucide-react';
import { Button, Card, Field, Modal, Select, Toast } from '@/components/ui';
import { CurrencyInput, formatCurrency } from '@/components/currency-input';
import {
  adjustSavingsGoal,
  deleteBudget,
  deleteSavingsGoal,
  saveBudget,
  saveSavingsGoal,
  type BudgetOverview,
} from '@/server/budget-actions';

type Category = { id: string; name: string; color: string };

export function BudgetManager({
  initialOverview,
  initialCategories,
}: {
  initialOverview: BudgetOverview;
  initialCategories: Category[];
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const budgetIdempotencyKeyRef = useRef<string | null>(null);
  const goalIdempotencyKeyRef = useRef<string | null>(null);
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'danger' } | null>(null);
  const [budgetOpen, setBudgetOpen] = useState(false);
  const [budgetStep, setBudgetStep] = useState<1 | 2>(1);
  const [budgetCategoryId, setBudgetCategoryId] = useState('');
  const [budgetName, setBudgetName] = useState('');
  const [budgetLimit, setBudgetLimit] = useState(0);
  const [goalOpen, setGoalOpen] = useState(false);
  const [goalName, setGoalName] = useState('');
  const [goalTarget, setGoalTarget] = useState(0);
  const [goalSaved, setGoalSaved] = useState(0);
  const [goalDate, setGoalDate] = useState('');
  const [goalEditId, setGoalEditId] = useState<string | undefined>();
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [adjustGoalId, setAdjustGoalId] = useState('');
  const [adjustAmount, setAdjustAmount] = useState(0);
  const [adjustDirection, setAdjustDirection] = useState<'add' | 'remove'>('add');

  function openBudget() {
    budgetIdempotencyKeyRef.current = crypto.randomUUID();
    setBudgetStep(1);
    setBudgetCategoryId('');
    setBudgetName('');
    setBudgetLimit(0);
    setBudgetOpen(true);
  }

  function selectBudgetCategory() {
    if (!budgetCategoryId) {
      setBudgetName('Aylık toplam bütçe');
    } else {
      setBudgetName(
        initialCategories.find((category) => category.id === budgetCategoryId)?.name ?? '',
      );
    }
    setBudgetStep(2);
  }

  function handleBudgetSubmit(event: FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await saveBudget({
        idempotencyKey:
          budgetIdempotencyKeyRef.current ??
          (budgetIdempotencyKeyRef.current = crypto.randomUUID()),
        name: budgetName,
        categoryId: budgetCategoryId || null,
        limit: budgetLimit,
      });
      setToast({ message: result.message, tone: result.ok ? 'success' : 'danger' });
      if (result.ok) {
        setBudgetOpen(false);
        budgetIdempotencyKeyRef.current = null;
        router.refresh();
      }
    });
  }

  function openGoal(goal?: BudgetOverview['goals'][number]) {
    goalIdempotencyKeyRef.current = goal ? null : crypto.randomUUID();
    setGoalEditId(goal?.id);
    setGoalName(goal?.name ?? '');
    setGoalTarget(goal?.targetAmount ?? 0);
    setGoalSaved(goal?.savedAmount ?? 0);
    setGoalDate(goal?.targetDate ?? '');
    setGoalOpen(true);
  }

  function handleGoalSubmit(event: FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const result = await saveSavingsGoal({
        id: goalEditId,
        idempotencyKey: goalEditId
          ? undefined
          : (goalIdempotencyKeyRef.current ??= crypto.randomUUID()),
        name: goalName,
        targetAmount: goalTarget,
        savedAmount: goalSaved,
        targetDate: goalDate || null,
      });
      setToast({ message: result.message, tone: result.ok ? 'success' : 'danger' });
      if (result.ok) {
        setGoalOpen(false);
        goalIdempotencyKeyRef.current = null;
        router.refresh();
      }
    });
  }

  function openAdjustment(goalId: string, direction: 'add' | 'remove') {
    setAdjustGoalId(goalId);
    setAdjustDirection(direction);
    setAdjustAmount(0);
    setAdjustOpen(true);
  }

  function handleAdjustment(event: FormEvent) {
    event.preventDefault();
    startTransition(async () => {
      const signedAmount = adjustDirection === 'add' ? adjustAmount : -adjustAmount;
      const result = await adjustSavingsGoal(adjustGoalId, signedAmount);
      setToast({ message: result.message, tone: result.ok ? 'success' : 'danger' });
      if (result.ok) {
        setAdjustOpen(false);
        router.refresh();
      }
    });
  }

  function deleteItem(action: () => Promise<{ ok: boolean; message: string }>) {
    if (!window.confirm('Bu kayıt silinecek. Silme işlemine devam edilsin mi?')) return;
    startTransition(async () => {
      const result = await action();
      setToast({ message: result.message, tone: result.ok ? 'success' : 'danger' });
      if (result.ok) router.refresh();
    });
  }

  return (
    <>
      <header className="budget-header">
        <div>
          <p className="budget-header__eyebrow">Akıllı bütçe ve tasarruf</p>
          <h1>Bütçe</h1>
        </div>
        <div className="budget-header__actions">
          <Button variant="secondary" onClick={() => openGoal()}>
            <PiggyBank size={18} /> Hedef ekle
          </Button>
          <Button onClick={openBudget}>
            <Plus size={18} /> Bütçe ekle
          </Button>
        </div>
      </header>

      {initialOverview.recommendations.length > 0 ? (
        <Card className="budget-recommendations" aria-labelledby="recommendation-title">
          <div>
            <p className="budget-section-eyebrow">Son 3 ayın ortalaması</p>
            <h2 id="recommendation-title">Önerilen bütçe taslağı</h2>
          </div>
          <div className="budget-recommendation-list">
            {initialOverview.recommendations.slice(0, 6).map((item) => (
              <button
                type="button"
                className="budget-recommendation"
                key={item.categoryId}
                onClick={() => {
                  setBudgetCategoryId(item.categoryId);
                  setBudgetName(item.categoryName);
                  setBudgetLimit(item.amount);
                  setBudgetStep(2);
                  setBudgetOpen(true);
                }}
              >
                <span>{item.categoryName}</span>
                <strong>{formatCurrency(item.amount)}</strong>
              </button>
            ))}
          </div>
        </Card>
      ) : null}

      <section className="budget-section" aria-labelledby="budget-status-title">
        <div className="budget-section__heading">
          <div>
            <p className="budget-section-eyebrow">Bu ay</p>
            <h2 id="budget-status-title">Bütçe durumu</h2>
          </div>
          <strong className="budget-projection">
            Ay sonu tahmini: <span>{formatCurrency(initialOverview.projection)}</span>
          </strong>
        </div>

        {initialOverview.budgets.length === 0 ? (
          <Card className="budget-empty">Henüz bu ay için bütçe tanımlanmadı.</Card>
        ) : (
          <div className="budget-card-grid">
            {initialOverview.budgets.map((budget) => {
              const tone =
                budget.percent >= 100 ? 'danger' : budget.percent >= 80 ? 'warning' : 'success';
              const barWidth = Math.min(100, budget.percent);
              return (
                <Card className="budget-status-card" key={budget.id}>
                  <div className="budget-status-card__heading">
                    <div>
                      <h3>{budget.categoryName ?? budget.name}</h3>
                      <p>
                        {formatCurrency(budget.spent)} / {formatCurrency(budget.limit)}
                      </p>
                    </div>
                    {tone === 'success' ? (
                      <CheckCircle2 aria-hidden="true" />
                    ) : (
                      <AlertTriangle aria-hidden="true" />
                    )}
                  </div>
                  <div
                    className={`budget-progress budget-progress--${tone}`}
                    role="progressbar"
                    aria-label={`${budget.categoryName ?? budget.name} bütçe kullanımı`}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    aria-valuenow={barWidth}
                  >
                    <span style={{ width: `${barWidth}%` }} />
                  </div>
                  <div className="budget-status-card__meta">
                    <strong>%{budget.percent}</strong>
                    <span>
                      {budget.remaining >= 0
                        ? `${formatCurrency(budget.remaining)} kaldı`
                        : `${formatCurrency(-budget.remaining)} aşıldı`}
                    </span>
                  </div>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`${budget.categoryName ?? budget.name} bütçesini sil`}
                    onClick={() => deleteItem(() => deleteBudget(budget.id))}
                  >
                    <Trash2 size={18} />
                  </button>
                </Card>
              );
            })}
          </div>
        )}
      </section>

      <section className="budget-section" aria-labelledby="goal-title">
        <div className="budget-section__heading">
          <div>
            <p className="budget-section-eyebrow">Biriktirme planı</p>
            <h2 id="goal-title">Tasarruf hedefleri</h2>
          </div>
        </div>
        {initialOverview.goals.length === 0 ? (
          <Card className="budget-empty">Henüz tasarruf hedefi yok.</Card>
        ) : (
          <div className="goal-card-grid">
            {initialOverview.goals.map((goal) => (
              <Card className="goal-card" key={goal.id}>
                <div className="goal-card__heading">
                  <div>
                    <h3>{goal.name}</h3>
                    {goal.targetDate ? (
                      <p>
                        Hedef tarih:{' '}
                        {new Date(`${goal.targetDate}T12:00:00`).toLocaleDateString('tr-TR', {
                          day: 'numeric',
                          month: 'long',
                          year: 'numeric',
                        })}
                      </p>
                    ) : (
                      <p>Hedef tarih belirtilmemiş</p>
                    )}
                  </div>
                  <strong>%{goal.progress}</strong>
                </div>
                <div
                  className="goal-progress"
                  role="progressbar"
                  aria-label={`${goal.name} ilerlemesi`}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={goal.progress}
                >
                  <span style={{ width: `${goal.progress}%` }} />
                </div>
                <p className="goal-amount">
                  <strong>{formatCurrency(goal.savedAmount)}</strong> /{' '}
                  {formatCurrency(goal.targetAmount)}
                </p>
                {goal.progress === 100 ? (
                  <p className="goal-complete">
                    <CheckCircle2 size={18} /> Hedef tamamlandı
                  </p>
                ) : goal.monthlyAmount > 0 ? (
                  <p className="goal-monthly">
                    Ayda yaklaşık <strong>{formatCurrency(goal.monthlyAmount)}</strong>{' '}
                    ayırmalısınız
                  </p>
                ) : (
                  <p className="goal-monthly">Hedef tarihini kontrol edin.</p>
                )}
                <div className="goal-actions">
                  <Button variant="secondary" onClick={() => openAdjustment(goal.id, 'add')}>
                    <Plus size={16} /> Para ekle
                  </Button>
                  <Button variant="secondary" onClick={() => openAdjustment(goal.id, 'remove')}>
                    <TrendingDown size={16} /> Çıkar
                  </Button>
                  <Button variant="secondary" onClick={() => openGoal(goal)}>
                    Düzenle
                  </Button>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`${goal.name} hedefini sil`}
                    onClick={() => deleteItem(() => deleteSavingsGoal(goal.id))}
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </section>

      <Modal
        open={budgetOpen}
        title="Bütçe oluştur"
        description="Kategori seçin, sonra aylık limitinizi belirleyin."
        onClose={() => setBudgetOpen(false)}
      >
        {budgetStep === 1 ? (
          <div className="budget-wizard">
            <Field label="Kategori" id="budget-category">
              <Select
                id="budget-category"
                value={budgetCategoryId}
                onChange={(event) => setBudgetCategoryId(event.target.value)}
              >
                <option value="">Aylık toplam</option>
                {initialCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="modal-actions">
              <Button onClick={selectBudgetCategory}>Devam et</Button>
            </div>
          </div>
        ) : (
          <form className="budget-wizard" onSubmit={handleBudgetSubmit}>
            <Field label="Bütçe adı" id="budget-name">
              <input
                id="budget-name"
                className="field-control"
                value={budgetName}
                onChange={(event) => setBudgetName(event.target.value)}
                maxLength={50}
              />
            </Field>
            <Field label="Aylık limit" id="budget-limit" hint="Örneğin 5.000,00 ₺">
              <CurrencyInput id="budget-limit" value={budgetLimit} onChange={setBudgetLimit} />
            </Field>
            <div className="modal-actions">
              <Button variant="secondary" onClick={() => setBudgetStep(1)}>
                Geri
              </Button>
              <Button type="submit" disabled={isPending || budgetLimit <= 0 || !budgetName.trim()}>
                {isPending ? 'Kaydediliyor...' : 'Kaydet'}
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={goalOpen}
        title={goalEditId ? 'Tasarruf hedefini düzenle' : 'Yeni tasarruf hedefi'}
        onClose={() => setGoalOpen(false)}
      >
        <form className="budget-wizard" onSubmit={handleGoalSubmit}>
          <Field label="Hedef adı" id="goal-name">
            <input
              id="goal-name"
              className="field-control"
              value={goalName}
              onChange={(event) => setGoalName(event.target.value)}
              maxLength={50}
            />
          </Field>
          <Field label="Hedef tutar" id="goal-target">
            <CurrencyInput id="goal-target" value={goalTarget} onChange={setGoalTarget} />
          </Field>
          <Field label="Mevcut birikim" id="goal-saved">
            <CurrencyInput id="goal-saved" value={goalSaved} onChange={setGoalSaved} />
          </Field>
          <Field label="Hedef tarih" id="goal-date" hint="İsteğe bağlı">
            <input
              id="goal-date"
              className="field-control"
              type="date"
              value={goalDate}
              onChange={(event) => setGoalDate(event.target.value)}
            />
          </Field>
          <div className="modal-actions">
            <Button type="submit" disabled={isPending || !goalName.trim() || goalTarget <= 0}>
              {isPending ? 'Kaydediliyor...' : 'Kaydet'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={adjustOpen}
        title={adjustDirection === 'add' ? 'Tasarrufa para ekle' : 'Tasarruftan para çıkar'}
        onClose={() => setAdjustOpen(false)}
      >
        <form className="budget-wizard" onSubmit={handleAdjustment}>
          <Field label="Tutar" id="adjust-amount">
            <CurrencyInput id="adjust-amount" value={adjustAmount} onChange={setAdjustAmount} />
          </Field>
          <div className="modal-actions">
            <Button type="submit" disabled={isPending || adjustAmount <= 0}>
              {isPending ? 'İşleniyor...' : 'Uygula'}
            </Button>
          </div>
        </form>
      </Modal>

      {toast ? <Toast message={toast.message} tone={toast.tone} /> : null}
    </>
  );
}
