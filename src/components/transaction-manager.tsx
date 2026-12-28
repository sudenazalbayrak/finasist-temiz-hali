'use client';

import { useEffect, useMemo, useRef, useState, useTransition, type FormEvent } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  ArrowDownCircle,
  ArrowUpCircle,
  Bus,
  Circle,
  HeartPulse,
  GraduationCap,
  Home,
  Landmark,
  Pencil,
  Plus,
  ReceiptText,
  RotateCcw,
  Search,
  SlidersHorizontal,
  Sparkles,
  Shirt,
  ShoppingCart,
  Ticket,
  Trash2,
  WalletCards,
} from 'lucide-react';
import { Button, Card, EmptyState, Field, Modal, Select, Textarea, Toast } from '@/components/ui';
import { CurrencyInput, formatCurrency } from '@/components/currency-input';
import {
  deleteTransaction,
  hideCategory,
  restoreTransaction,
  saveCategory,
  deleteRecurringRule,
  listTransactions,
  saveRecurringRule,
  setRecurringRuleActive,
  saveTransaction,
  type ActionResult,
} from '@/server/transaction-actions';
import {
  suggestCategoriesForTransactions,
  suggestCategory,
  type CategorySuggestion,
} from '@/server/ai/category-suggestion';

type Category = {
  id: string;
  name: string;
  type: 'GELIR' | 'GIDER';
  color: string;
  icon: string;
  isDefault: boolean;
};

type Transaction = {
  id: string;
  amount: number;
  type: 'GELIR' | 'GIDER';
  date: string;
  description: string | null;
  note: string | null;
  categoryId: string | null;
  category: { id: string; name: string; color: string; icon: string } | null;
};

type RecurringRule = {
  id: string;
  name: string;
  amount: number;
  type: 'GELIR' | 'GIDER';
  categoryId: string | null;
  frequency: 'GUNLUK' | 'HAFTALIK' | 'AYLIK' | 'YILLIK';
  startDate: string;
  endDate: string | null;
  active: boolean;
};

const iconMap = {
  'shopping-cart': ShoppingCart,
  receipt: ReceiptText,
  home: Home,
  bus: Bus,
  'heart-pulse': HeartPulse,
  ticket: Ticket,
  'graduation-cap': GraduationCap,
  shirt: Shirt,
  circle: Circle,
  wallet: WalletCards,
  banknote: Landmark,
};

function CategoryIcon({ name, color }: { name: string; color: string }) {
  const Icon = iconMap[name as keyof typeof iconMap] ?? Circle;
  return (
    <span className="category-icon" style={{ backgroundColor: color }} aria-hidden="true">
      <Icon size={18} />
    </span>
  );
}

function todayValue() {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  return new Date(now.getTime() - offset * 60_000).toISOString().slice(0, 10);
}

function transactionDateLabel(dateValue: string) {
  const today = todayValue();
  const yesterday = new Date(`${today}T12:00:00`);
  yesterday.setDate(yesterday.getDate() - 1);
  const offset = yesterday.getTimezoneOffset();
  const yesterdayValue = new Date(yesterday.getTime() - offset * 60_000).toISOString().slice(0, 10);
  if (dateValue === today) return 'Bugün';
  if (dateValue === yesterdayValue) return 'Dün';
  return new Date(`${dateValue}T12:00:00`).toLocaleDateString('tr-TR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function TransactionManager({
  initialCategories,
  initialTransactions,
  initialRecurringRules = [],
}: {
  initialCategories: Category[];
  initialTransactions: Transaction[];
  initialRecurringRules?: RecurringRule[];
}) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [categories, setCategories] = useState(initialCategories);
  const [transactions, setTransactions] = useState(initialTransactions);
  const [recurringRules, setRecurringRules] = useState(initialRecurringRules);
  const [transactionOpen, setTransactionOpen] = useState(false);
  const [categoryOpen, setCategoryOpen] = useState(false);
  const [editingTransaction, setEditingTransaction] = useState<Transaction | null>(null);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [type, setType] = useState<'GELIR' | 'GIDER'>('GIDER');
  const [amount, setAmount] = useState(0);
  const [categoryId, setCategoryId] = useState('');
  const [date, setDate] = useState(todayValue());
  const [description, setDescription] = useState('');
  const [note, setNote] = useState('');
  const [categoryName, setCategoryName] = useState('');
  const [categoryType, setCategoryType] = useState<'GELIR' | 'GIDER'>('GIDER');
  const [categoryColor, setCategoryColor] = useState('#64748B');
  const [categoryIcon, setCategoryIcon] = useState('circle');
  const [errors, setErrors] = useState<Record<string, string[]>>({});
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'danger' } | null>(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [period, setPeriod] = useState(searchParams.get('donem') ?? 'all');
  const [filterType, setFilterType] = useState(searchParams.get('tur') ?? 'all');
  const [filterCategoryId, setFilterCategoryId] = useState(searchParams.get('kategori') ?? '');
  const [fromDate, setFromDate] = useState(searchParams.get('baslangic') ?? '');
  const [toDate, setToDate] = useState(searchParams.get('bitis') ?? '');
  const [minAmount, setMinAmount] = useState(searchParams.get('min') ?? '');
  const [maxAmount, setMaxAmount] = useState(searchParams.get('maks') ?? '');
  const [searchText, setSearchText] = useState(searchParams.get('ara') ?? '');
  const [summary, setSummary] = useState({ income: 0, expense: 0, difference: 0 });
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [recurringOpen, setRecurringOpen] = useState(false);
  const [recurringName, setRecurringName] = useState('');
  const [recurringAmount, setRecurringAmount] = useState(0);
  const [recurringType, setRecurringType] = useState<'GELIR' | 'GIDER'>('GIDER');
  const [recurringCategoryId, setRecurringCategoryId] = useState('');
  const [recurringFrequency, setRecurringFrequency] = useState<
    'GUNLUK' | 'HAFTALIK' | 'AYLIK' | 'YILLIK'
  >('AYLIK');
  const [recurringStartDate, setRecurringStartDate] = useState(todayValue());
  const [recurringEndDate, setRecurringEndDate] = useState('');
  const [deletedTransaction, setDeletedTransaction] = useState<Transaction | null>(null);
  const [undoVisible, setUndoVisible] = useState(false);
  const [categorySuggestion, setCategorySuggestion] = useState<CategorySuggestion | null>(null);
  const [suggestionLoading, setSuggestionLoading] = useState(false);
  const [isPending, startTransition] = useTransition();
  const transactionIdempotencyKeyRef = useRef<string | null>(null);
  const recurringIdempotencyKeyRef = useRef<string | null>(null);

  const visibleCategories = useMemo(
    () => categories.filter((category) => category.type === type),
    [categories, type],
  );

  useEffect(() => {
    if (!transactionOpen || editingTransaction || !description.trim()) {
      return;
    }
    const timeout = window.setTimeout(async () => {
      const result = await suggestCategory({ description, amount, type });
      setCategorySuggestion(result.ok ? result.suggestion : null);
      setSuggestionLoading(false);
    }, 500);
    return () => window.clearTimeout(timeout);
  }, [amount, description, editingTransaction, transactionOpen, type]);

  function currentFilterInput(cursor?: string) {
    return {
      period,
      from: period === 'custom' ? fromDate || undefined : undefined,
      to: period === 'custom' ? toDate || undefined : undefined,
      type: filterType as 'all' | 'GELIR' | 'GIDER',
      categoryId: filterCategoryId || undefined,
      minAmount: minAmount ? Number(minAmount) : undefined,
      maxAmount: maxAmount ? Number(maxAmount) : undefined,
      search: searchText || undefined,
      cursor,
    };
  }

  async function applyFilters(cursor?: string) {
    const result = await listTransactions(currentFilterInput(cursor));
    if (!result.ok) {
      showResult({ ok: false, message: result.message ?? 'Filtreler uygulanamadı.' });
      return;
    }
    setTransactions((current) =>
      cursor ? [...current, ...result.transactions] : result.transactions,
    );
    setSummary(result.summary);
    setNextCursor(result.nextCursor);

    const params = new URLSearchParams();
    if (period !== 'all') params.set('donem', period);
    if (filterType !== 'all') params.set('tur', filterType);
    if (filterCategoryId) params.set('kategori', filterCategoryId);
    if (period === 'custom' && fromDate) params.set('baslangic', fromDate);
    if (period === 'custom' && toDate) params.set('bitis', toDate);
    if (minAmount) params.set('min', minAmount);
    if (maxAmount) params.set('maks', maxAmount);
    if (searchText) params.set('ara', searchText);
    router.replace(params.size ? `/islemler?${params.toString()}` : '/islemler');
  }

  function openTransaction(transaction?: Transaction) {
    setErrors({});
    setCategorySuggestion(null);
    setSuggestionLoading(false);
    if (transaction) {
      setEditingTransaction(transaction);
      setType(transaction.type);
      setAmount(transaction.amount);
      setCategoryId(transaction.categoryId ?? '');
      setDate(transaction.date);
      setDescription(transaction.description ?? '');
      setNote(transaction.note ?? '');
    } else {
      transactionIdempotencyKeyRef.current = null;
      setEditingTransaction(null);
      setType('GIDER');
      setAmount(0);
      setCategoryId(categories.find((category) => category.type === 'GIDER')?.id ?? '');
      setDate(todayValue());
      setDescription('');
      setNote('');
    }
    setTransactionOpen(true);
  }

  function openCategory(category?: Category) {
    setErrors({});
    setEditingCategory(category ?? null);
    setCategoryName(category?.name ?? '');
    setCategoryType(category?.type ?? 'GIDER');
    setCategoryColor(category?.color ?? '#64748B');
    setCategoryIcon(category?.icon ?? 'circle');
    setCategoryOpen(true);
  }

  function showResult(result: ActionResult) {
    setToast({ message: result.message, tone: result.ok ? 'success' : 'danger' });
  }

  async function suggestUncategorizedTransactions() {
    const uncategorized = transactions
      .filter((transaction) => !transaction.categoryId)
      .slice(0, 50);
    if (uncategorized.length === 0) {
      setToast({ message: 'Tüm işlemlerin kategorisi seçilmiş.', tone: 'success' });
      return;
    }
    const result = await suggestCategoriesForTransactions({
      transactions: uncategorized.map((transaction) => ({
        id: transaction.id,
        description: transaction.description ?? '',
        amount: transaction.amount,
        type: transaction.type,
      })),
    });
    if (!result.ok) {
      setToast({ message: 'Öneriler şu anda hazırlanamadı.', tone: 'danger' });
      return;
    }
    const suggestedCount = result.suggestions.filter((item) => item.suggestion.categoryId).length;
    setToast({
      message: suggestedCount
        ? `${suggestedCount} işlem için öneri hazırlandı. İşlemi düzenleyerek tek dokunuşla onaylayın.`
        : 'Bu işlemler için güvenilir bir öneri bulunamadı.',
      tone: suggestedCount ? 'success' : 'danger',
    });
  }

  async function submitTransaction(event: FormEvent) {
    event.preventDefault();
    if (isPending) return;
    if (date > todayValue() && !window.confirm('Bu tarih ileride. Yine de kaydedelim mi?')) return;

    const idempotencyKey = editingTransaction
      ? undefined
      : (transactionIdempotencyKeyRef.current ??= crypto.randomUUID());
    const selectedCategory = categories.find((category) => category.id === categoryId);
    const snapshot: Transaction = {
      id: editingTransaction?.id ?? `optimistic-${idempotencyKey}`,
      amount,
      type,
      date,
      description: description || null,
      note: note || null,
      categoryId,
      category: selectedCategory
        ? {
            id: selectedCategory.id,
            name: selectedCategory.name,
            color: selectedCategory.color,
            icon: selectedCategory.icon,
          }
        : null,
    };

    startTransition(async () => {
      if (editingTransaction) {
        setTransactions((current) =>
          current.map((transaction) =>
            transaction.id === editingTransaction.id ? snapshot : transaction,
          ),
        );
      } else {
        setTransactions((current) => [snapshot, ...current]);
      }

      const result = await saveTransaction({
        id: editingTransaction?.id,
        idempotencyKey,
        amount,
        type,
        categoryId,
        date,
        description,
        note,
      });
      if (!result.ok) {
        setErrors(result.fieldErrors ?? {});
        setTransactions(initialTransactions);
      } else {
        transactionIdempotencyKeyRef.current = null;
        if (result.transactionId) {
          setTransactions((current) =>
            current.map((transaction) =>
              transaction.id === snapshot.id
                ? { ...transaction, id: result.transactionId as string }
                : transaction,
            ),
          );
        }
        setTransactionOpen(false);
      }
      showResult(result);
    });
  }

  async function submitCategory(event: FormEvent) {
    event.preventDefault();
    if (isPending) return;
    startTransition(async () => {
      const result = await saveCategory({
        id: editingCategory?.id || undefined,
        name: categoryName,
        type: categoryType,
        color: categoryColor,
        icon: categoryIcon,
      });
      if (result.ok) {
        if (editingCategory?.id) {
          setCategories((current) =>
            current.map((category) =>
              category.id === editingCategory.id
                ? {
                    ...category,
                    name: categoryName,
                    type: categoryType,
                    color: categoryColor,
                    icon: categoryIcon,
                  }
                : category,
            ),
          );
        } else {
          setCategories((current) => [
            ...current,
            {
              id: result.transactionId ?? `new-category-${crypto.randomUUID()}`,
              name: categoryName,
              type: categoryType,
              color: categoryColor,
              icon: categoryIcon,
              isDefault: false,
            },
          ]);
        }
        setCategoryOpen(false);
      } else {
        setErrors(result.fieldErrors ?? {});
      }
      showResult(result);
    });
  }

  async function removeTransaction(transaction: Transaction) {
    if (!window.confirm('Bu işlem silinsin mi? 10 saniye içinde geri alınabilir.')) return;
    setTransactions((current) => current.filter((item) => item.id !== transaction.id));
    setDeletedTransaction(transaction);
    setUndoVisible(true);
    startTransition(async () => {
      const result = await deleteTransaction(transaction.id);
      showResult(result);
    });
    window.setTimeout(() => {
      setUndoVisible(false);
      setDeletedTransaction(null);
    }, 10_000);
  }

  async function undoDelete() {
    if (!deletedTransaction) return;
    setTransactions((current) => [deletedTransaction, ...current]);
    setUndoVisible(false);
    startTransition(async () => {
      const result = await restoreTransaction(deletedTransaction.id);
      showResult(result);
    });
  }

  async function removeCategory(category: Category) {
    if (category.isDefault) {
      showResult({ ok: false, message: 'Varsayılan kategoriler korunur.' });
      return;
    }
    if (
      !window.confirm(
        'Kategori gizlensin mi? "Diğer" kategorisine işlem taşıma seçeneği uygulanacaktır.',
      )
    )
      return;
    startTransition(async () => {
      const result = await hideCategory(category.id, true);
      if (result.ok) {
        setCategories((current) => current.filter((item) => item.id !== category.id));
      }
      showResult(result);
    });
  }

  function openRecurring() {
    recurringIdempotencyKeyRef.current = crypto.randomUUID();
    setErrors({});
    setRecurringName('');
    setRecurringAmount(0);
    setRecurringType('GIDER');
    setRecurringCategoryId(categories.find((category) => category.type === 'GIDER')?.id ?? '');
    setRecurringFrequency('AYLIK');
    setRecurringStartDate(todayValue());
    setRecurringEndDate('');
  }

  async function submitRecurring(event: FormEvent) {
    event.preventDefault();
    if (isPending) return;
    startTransition(async () => {
      const result = await saveRecurringRule({
        idempotencyKey:
          recurringIdempotencyKeyRef.current ??
          (recurringIdempotencyKeyRef.current = crypto.randomUUID()),
        name: recurringName,
        amount: recurringAmount,
        type: recurringType,
        categoryId: recurringCategoryId,
        frequency: recurringFrequency,
        startDate: recurringStartDate,
        endDate: recurringEndDate,
      });
      if (result.ok) {
        setRecurringOpen(false);
        recurringIdempotencyKeyRef.current = null;
        setRecurringRules((current) => [
          {
            id: `new-${crypto.randomUUID()}`,
            name: recurringName,
            amount: recurringAmount,
            type: recurringType,
            categoryId: recurringCategoryId,
            frequency: recurringFrequency,
            startDate: recurringStartDate,
            endDate: recurringEndDate || null,
            active: true,
          },
          ...current,
        ]);
      } else {
        setErrors(result.fieldErrors ?? {});
      }
      showResult(result);
    });
  }

  async function toggleRecurring(rule: RecurringRule) {
    startTransition(async () => {
      const result = await setRecurringRuleActive(rule.id, !rule.active);
      if (result.ok) {
        setRecurringRules((current) =>
          current.map((item) => (item.id === rule.id ? { ...item, active: !item.active } : item)),
        );
      }
      showResult(result);
    });
  }

  async function removeRecurring(rule: RecurringRule) {
    if (!window.confirm('Tekrarlayan işlem kuralı silinsin mi?')) return;
    startTransition(async () => {
      const result = await deleteRecurringRule(rule.id);
      if (result.ok) setRecurringRules((current) => current.filter((item) => item.id !== rule.id));
      showResult(result);
    });
  }

  return (
    <div className="transactions-page__content">
      <header className="transactions-header">
        <div>
          <p className="transactions-header__eyebrow">Gelir-gider ve işlem yönetimi</p>
          <h1>İşlemler</h1>
        </div>
        <div className="transactions-header__actions">
          <Button variant="secondary" onClick={suggestUncategorizedTransactions}>
            <Sparkles size={18} aria-hidden="true" />
            Kategorisizleri öner
          </Button>
          <Button variant="secondary" onClick={() => openCategory()}>
            Kategoriler
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              openRecurring();
              setRecurringOpen(true);
            }}
          >
            Tekrarlayan
          </Button>
          <Button onClick={() => openTransaction()}>
            <Plus size={20} aria-hidden="true" />
            Ekle
          </Button>
        </div>
      </header>

      <Card className="transaction-filter-card">
        <div className="transaction-search">
          <label htmlFor="transaction-search">
            <Search size={18} aria-hidden="true" />
            İşlem ara
          </label>
          <input
            id="transaction-search"
            className="field-control"
            value={searchText}
            maxLength={100}
            onChange={(event) => setSearchText(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') void applyFilters();
            }}
            placeholder="Açıklamada ara"
          />
          <Button
            variant="secondary"
            onClick={() => setFilterOpen((open) => !open)}
            aria-expanded={filterOpen}
          >
            <SlidersHorizontal size={18} aria-hidden="true" /> Filtrele
          </Button>
        </div>
        {filterOpen ? (
          <div className="transaction-filter-grid">
            <Field label="Dönem" id="filter-period">
              <Select
                id="filter-period"
                value={period}
                onChange={(event) => setPeriod(event.currentTarget.value)}
              >
                <option value="all">Tümü</option>
                <option value="today">Bugün</option>
                <option value="week">Bu hafta</option>
                <option value="month">Bu ay</option>
                <option value="year">Bu yıl</option>
                <option value="custom">Özel</option>
              </Select>
            </Field>
            {period === 'custom' ? (
              <>
                <Field label="Başlangıç" id="filter-from">
                  <input
                    id="filter-from"
                    className="field-control"
                    type="date"
                    value={fromDate}
                    onChange={(event) => setFromDate(event.currentTarget.value)}
                  />
                </Field>
                <Field label="Bitiş" id="filter-to">
                  <input
                    id="filter-to"
                    className="field-control"
                    type="date"
                    value={toDate}
                    onChange={(event) => setToDate(event.currentTarget.value)}
                  />
                </Field>
              </>
            ) : null}
            <Field label="Tür" id="filter-type">
              <Select
                id="filter-type"
                value={filterType}
                onChange={(event) => setFilterType(event.currentTarget.value)}
              >
                <option value="all">Tümü</option>
                <option value="GELIR">Gelir</option>
                <option value="GIDER">Gider</option>
              </Select>
            </Field>
            <Field label="Kategori" id="filter-category">
              <Select
                id="filter-category"
                value={filterCategoryId}
                onChange={(event) => setFilterCategoryId(event.currentTarget.value)}
              >
                <option value="">Tümü</option>
                {categories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="En az (₺)" id="filter-min">
              <input
                id="filter-min"
                className="field-control"
                type="number"
                min="0"
                step="0.01"
                value={minAmount ? Number(minAmount) / 100 : ''}
                onChange={(event) =>
                  setMinAmount(
                    event.currentTarget.value
                      ? String(Math.round(Number(event.currentTarget.value) * 100))
                      : '',
                  )
                }
              />
            </Field>
            <Field label="En çok (₺)" id="filter-max">
              <input
                id="filter-max"
                className="field-control"
                type="number"
                min="0"
                step="0.01"
                value={maxAmount ? Number(maxAmount) / 100 : ''}
                onChange={(event) =>
                  setMaxAmount(
                    event.currentTarget.value
                      ? String(Math.round(Number(event.currentTarget.value) * 100))
                      : '',
                  )
                }
              />
            </Field>
            <div className="transaction-filter-grid__actions">
              <Button
                variant="secondary"
                onClick={() => {
                  setPeriod('all');
                  setFilterType('all');
                  setFilterCategoryId('');
                  setFromDate('');
                  setToDate('');
                  setMinAmount('');
                  setMaxAmount('');
                  setSearchText('');
                  setTransactions(initialTransactions);
                  setSummary({ income: 0, expense: 0, difference: 0 });
                  setNextCursor(null);
                  router.replace('/islemler');
                }}
              >
                Temizle
              </Button>
              <Button onClick={() => void applyFilters()}>Sonuçları göster</Button>
            </div>
          </div>
        ) : null}
        <div className="transaction-summary" aria-label="Seçilen filtre toplamları">
          <span>
            Gelir <strong>{formatCurrency(summary.income)}</strong>
          </span>
          <span>
            Gider <strong>{formatCurrency(summary.expense)}</strong>
          </span>
          <span>
            Fark <strong>{formatCurrency(summary.difference)}</strong>
          </span>
        </div>
      </Card>

      <Card className="transaction-list-card">
        {transactions.length === 0 ? (
          <EmptyState
            title="Henüz işlem yok"
            description="Gelir veya giderinizi büyük Ekle düğmesiyle kaydedin."
            action={<Button onClick={() => openTransaction()}>İlk işlemi ekle</Button>}
          />
        ) : (
          <div className="transaction-list" aria-label="İşlem listesi">
            {Array.from(new Set(transactions.map((transaction) => transaction.date))).map(
              (date) => (
                <section key={date} className="transaction-date-group">
                  <h2>{transactionDateLabel(date)}</h2>
                  {transactions
                    .filter((transaction) => transaction.date === date)
                    .map((transaction) => (
                      <article className="transaction-row" key={transaction.id}>
                        <div
                          className={`transaction-row__mark transaction-row__mark--${transaction.type.toLowerCase()}`}
                        >
                          {transaction.type === 'GELIR' ? (
                            <ArrowUpCircle size={24} aria-hidden="true" />
                          ) : (
                            <ArrowDownCircle size={24} aria-hidden="true" />
                          )}
                        </div>
                        <div className="transaction-row__main">
                          <strong>
                            {transaction.description ||
                              transaction.category?.name ||
                              (transaction.type === 'GELIR' ? 'Gelir' : 'Gider')}
                          </strong>
                          <span>
                            {transaction.category?.name ?? 'Kategori yok'} ·{' '}
                            {new Date(`${transaction.date}T12:00:00`).toLocaleDateString('tr-TR')}
                          </span>
                        </div>
                        <strong
                          className={`transaction-row__amount transaction-row__amount--${transaction.type.toLowerCase()}`}
                        >
                          {transaction.type === 'GELIR' ? '+' : '-'}
                          {formatCurrency(transaction.amount)}
                        </strong>
                        <div className="transaction-row__actions">
                          <Button
                            variant="secondary"
                            aria-label="İşlemi düzenle"
                            onClick={() => openTransaction(transaction)}
                          >
                            <Pencil size={18} aria-hidden="true" />
                          </Button>
                          <Button
                            variant="danger"
                            aria-label="İşlemi sil"
                            onClick={() => removeTransaction(transaction)}
                          >
                            <Trash2 size={18} aria-hidden="true" />
                          </Button>
                        </div>
                      </article>
                    ))}
                </section>
              ),
            )}
            {nextCursor ? (
              <div className="transaction-more">
                <Button
                  variant="secondary"
                  onClick={() => void applyFilters(nextCursor)}
                  disabled={isPending}
                >
                  Daha fazla göster
                </Button>
              </div>
            ) : null}
          </div>
        )}
      </Card>

      <Modal
        open={transactionOpen}
        title={editingTransaction ? 'İşlem düzenle' : 'Hızlı işlem ekle'}
        description="Tüm alanları doğrulayıp kaydedin."
        onClose={() => setTransactionOpen(false)}
      >
        <form className="transaction-form" onSubmit={submitTransaction}>
          <div className="transaction-type" role="group" aria-label="İşlem türü">
            <button
              type="button"
              className={type === 'GIDER' ? 'is-active' : ''}
              onClick={() => {
                setType('GIDER');
                setCategoryId(categories.find((category) => category.type === 'GIDER')?.id ?? '');
              }}
            >
              <ArrowDownCircle size={20} aria-hidden="true" /> Gider
            </button>
            <button
              type="button"
              className={type === 'GELIR' ? 'is-active' : ''}
              onClick={() => {
                setType('GELIR');
                setCategoryId(categories.find((category) => category.type === 'GELIR')?.id ?? '');
              }}
            >
              <ArrowUpCircle size={20} aria-hidden="true" /> Gelir
            </button>
          </div>

          <Field label="Tutar" id="transaction-amount" error={errors.amount?.[0]}>
            <CurrencyInput
              id="transaction-amount"
              value={amount}
              onChange={setAmount}
              inputMode="decimal"
              required
            />
          </Field>
          <Field label="Kategori" id="transaction-category" error={errors.categoryId?.[0]}>
            <Select
              id="transaction-category"
              value={categoryId}
              onChange={(event) => setCategoryId(event.currentTarget.value)}
              required
            >
              <option value="">Kategori seçin</option>
              {visibleCategories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Tarih" id="transaction-date" error={errors.date?.[0]}>
            <input
              id="transaction-date"
              className="field-control"
              type="date"
              value={date}
              max="9999-12-31"
              onChange={(event) => setDate(event.currentTarget.value)}
              required
            />
          </Field>
          <Field
            label="Açıklama"
            id="transaction-description"
            hint="En fazla 1.000 karakter"
            error={errors.description?.[0]}
          >
            <Textarea
              id="transaction-description"
              value={description}
              maxLength={1000}
              onChange={(event) => {
                setDescription(event.currentTarget.value);
                setCategorySuggestion(null);
                setSuggestionLoading(Boolean(event.currentTarget.value.trim()));
              }}
            />
          </Field>
          {suggestionLoading || categorySuggestion ? (
            <div className="category-suggestion" role="status" aria-live="polite">
              {suggestionLoading ? (
                <span className="category-suggestion__loading">
                  Kategori önerisi hazırlanıyor...
                </span>
              ) : categorySuggestion?.categoryId ? (
                <>
                  <span>
                    <Sparkles size={16} aria-hidden="true" />
                    Önerilen kategori: <strong>{categorySuggestion.categoryName}</strong>
                  </span>
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => setCategoryId(categorySuggestion.categoryId as string)}
                  >
                    Doğru
                  </Button>
                </>
              ) : (
                <span>Güvenilir bir kategori önerisi bulunamadı.</span>
              )}
            </div>
          ) : null}
          <Field label="Not" id="transaction-note" hint="İsteğe bağlı" error={errors.note?.[0]}>
            <Textarea
              id="transaction-note"
              value={note}
              maxLength={1000}
              onChange={(event) => setNote(event.currentTarget.value)}
            />
          </Field>
          <div className="transaction-form__actions">
            <Button variant="secondary" type="button" onClick={() => setTransactionOpen(false)}>
              Vazgeç
            </Button>
            <Button type="submit" disabled={isPending}>
              {isPending ? 'Kaydediliyor...' : 'Kaydet'}
            </Button>
          </div>
        </form>
      </Modal>

      <Modal
        open={categoryOpen}
        title={editingCategory ? 'Kategori düzenle' : 'Kategori yönetimi'}
        onClose={() => setCategoryOpen(false)}
      >
        {!editingCategory ? (
          <div className="category-manager">
            <div className="category-manager__list">
              {categories.map((category) => (
                <div className="category-chip" key={category.id}>
                  <CategoryIcon name={category.icon} color={category.color} />
                  <span>{category.name}</span>
                  <Button
                    variant="secondary"
                    aria-label={`${category.name} kategorisini düzenle`}
                    onClick={() => openCategory(category)}
                  >
                    <Pencil size={16} aria-hidden="true" />
                  </Button>
                  {!category.isDefault ? (
                    <Button
                      variant="danger"
                      aria-label={`${category.name} kategorisini gizle`}
                      onClick={() => removeCategory(category)}
                    >
                      <Trash2 size={16} aria-hidden="true" />
                    </Button>
                  ) : null}
                </div>
              ))}
            </div>
            <Button
              onClick={() =>
                openCategory({
                  id: '',
                  name: '',
                  type: 'GIDER',
                  color: '#64748B',
                  icon: 'circle',
                  isDefault: false,
                })
              }
            >
              <Plus size={18} aria-hidden="true" /> Yeni kategori
            </Button>
          </div>
        ) : (
          <form className="category-form" onSubmit={submitCategory}>
            <Field label="Kategori adı" id="category-name" error={errors.name?.[0]}>
              <input
                id="category-name"
                className="field-control"
                value={categoryName}
                maxLength={40}
                onChange={(event) => setCategoryName(event.currentTarget.value)}
                required
              />
            </Field>
            <Field label="Tür" id="category-type">
              <Select
                id="category-type"
                value={categoryType}
                disabled={Boolean(editingCategory.id)}
                onChange={(event) =>
                  setCategoryType(event.currentTarget.value as 'GELIR' | 'GIDER')
                }
              >
                <option value="GIDER">Gider</option>
                <option value="GELIR">Gelir</option>
              </Select>
            </Field>
            <Field label="Renk" id="category-color" error={errors.color?.[0]}>
              <input
                id="category-color"
                className="field-control"
                type="color"
                value={categoryColor}
                onChange={(event) => setCategoryColor(event.currentTarget.value)}
              />
            </Field>
            <Field label="İkon" id="category-icon">
              <Select
                id="category-icon"
                value={categoryIcon}
                onChange={(event) => setCategoryIcon(event.currentTarget.value)}
              >
                <option value="circle">Daire</option>
                <option value="shopping-cart">Alışveriş</option>
                <option value="receipt">Fiş</option>
                <option value="home">Ev</option>
                <option value="bus">Otobüs</option>
                <option value="heart-pulse">Kalp</option>
                <option value="ticket">Eğlence</option>
                <option value="graduation-cap">Eğitim</option>
                <option value="shirt">Giyim</option>
                <option value="wallet">Cüzdan</option>
                <option value="banknote">Banka</option>
              </Select>
            </Field>
            <div className="transaction-form__actions">
              <Button variant="secondary" type="button" onClick={() => setEditingCategory(null)}>
                Kategori listesi
              </Button>
              <Button type="submit" disabled={isPending}>
                Kaydet
              </Button>
            </div>
          </form>
        )}
      </Modal>

      <Modal
        open={recurringOpen}
        title="Tekrarlayan işlemler"
        description="Düzenli gelir ve gider kurallarını yönetin."
        onClose={() => setRecurringOpen(false)}
      >
        <div className="recurring-manager">
          <div className="recurring-list">
            {recurringRules.length === 0 ? (
              <EmptyState
                title="Tekrarlayan işlem yok"
                description="Aşağıdan ilk düzenli işleminizi ekleyin."
              />
            ) : (
              recurringRules.map((rule) => (
                <article className="recurring-row" key={rule.id}>
                  <div>
                    <strong>{rule.name}</strong>
                    <span>
                      {formatCurrency(rule.amount)} ·{' '}
                      {
                        {
                          GUNLUK: 'Günlük',
                          HAFTALIK: 'Haftalık',
                          AYLIK: 'Aylık',
                          YILLIK: 'Yıllık',
                        }[rule.frequency]
                      }
                    </span>
                  </div>
                  <div className="recurring-row__actions">
                    <Button variant="secondary" onClick={() => void toggleRecurring(rule)}>
                      {rule.active ? 'Duraklat' : 'Devam et'}
                    </Button>
                    <Button
                      variant="danger"
                      aria-label={`${rule.name} kuralını sil`}
                      onClick={() => void removeRecurring(rule)}
                    >
                      <Trash2 size={18} aria-hidden="true" />
                    </Button>
                  </div>
                </article>
              ))
            )}
          </div>
          <form className="recurring-form" onSubmit={submitRecurring}>
            <Field label="İşlem adı" id="recurring-name" error={errors.name?.[0]}>
              <input
                id="recurring-name"
                className="field-control"
                value={recurringName}
                maxLength={100}
                onChange={(event) => setRecurringName(event.currentTarget.value)}
                required
              />
            </Field>
            <Field label="Tutar" id="recurring-amount" error={errors.amount?.[0]}>
              <CurrencyInput
                id="recurring-amount"
                value={recurringAmount}
                onChange={setRecurringAmount}
                inputMode="decimal"
                required
              />
            </Field>
            <Field label="Tür" id="recurring-type">
              <Select
                id="recurring-type"
                value={recurringType}
                onChange={(event) =>
                  setRecurringType(event.currentTarget.value as 'GELIR' | 'GIDER')
                }
              >
                <option value="GIDER">Gider</option>
                <option value="GELIR">Gelir</option>
              </Select>
            </Field>
            <Field label="Kategori" id="recurring-category" error={errors.categoryId?.[0]}>
              <Select
                id="recurring-category"
                value={recurringCategoryId}
                onChange={(event) => setRecurringCategoryId(event.currentTarget.value)}
                required
              >
                <option value="">Kategori seçin</option>
                {categories
                  .filter((category) => category.type === recurringType)
                  .map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
              </Select>
            </Field>
            <Field label="Tekrar sıklığı" id="recurring-frequency">
              <Select
                id="recurring-frequency"
                value={recurringFrequency}
                onChange={(event) =>
                  setRecurringFrequency(
                    event.currentTarget.value as 'GUNLUK' | 'HAFTALIK' | 'AYLIK' | 'YILLIK',
                  )
                }
              >
                <option value="GUNLUK">Günlük</option>
                <option value="HAFTALIK">Haftalık</option>
                <option value="AYLIK">Aylık</option>
                <option value="YILLIK">Yıllık</option>
              </Select>
            </Field>
            <Field label="Başlangıç tarihi" id="recurring-start" error={errors.startDate?.[0]}>
              <input
                id="recurring-start"
                className="field-control"
                type="date"
                value={recurringStartDate}
                onChange={(event) => setRecurringStartDate(event.currentTarget.value)}
                required
              />
            </Field>
            <Field
              label="Bitiş tarihi (isteğe bağlı)"
              id="recurring-end"
              error={errors.endDate?.[0]}
            >
              <input
                id="recurring-end"
                className="field-control"
                type="date"
                value={recurringEndDate}
                onChange={(event) => setRecurringEndDate(event.currentTarget.value)}
              />
            </Field>
            <div className="transaction-form__actions">
              <Button variant="secondary" type="button" onClick={() => setRecurringOpen(false)}>
                Kapat
              </Button>
              <Button type="submit" disabled={isPending}>
                {isPending ? 'Kaydediliyor...' : 'Kural ekle'}
              </Button>
            </div>
          </form>
        </div>
      </Modal>

      {toast ? <Toast message={toast.message} tone={toast.tone} /> : null}
      {undoVisible ? (
        <div className="undo-toast" role="status">
          <span>İşlem silindi.</span>
          <Button variant="secondary" onClick={undoDelete}>
            <RotateCcw size={18} aria-hidden="true" /> Geri al
          </Button>
        </div>
      ) : null}
    </div>
  );
}
