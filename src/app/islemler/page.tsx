import { TransactionManager } from '@/components/transaction-manager';
import { requireUser } from '@/server/auth';
import { db } from '@/server/db';
import { ensureDefaultCategories } from '@/server/transaction-actions';
import { donemAraligi } from '@/lib/donem';
import { generateDueRecurringTransactions } from '@/server/recurring-generator';
import { syncDueInstallmentExpenses } from '@/server/debt-sync';

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<{ donem?: string; kategori?: string; tur?: string }>;
}) {
  const session = await requireUser();
  await ensureDefaultCategories();
  await syncDueInstallmentExpenses(session.user.id, { revalidate: false });
  const params = await searchParams;
  const categoryId = params.kategori;
  const now = new Date();
  const currentMonth = donemAraligi('ay').start;
  let throughDate = new Date(Date.UTC(currentMonth.getUTCFullYear(), currentMonth.getUTCMonth(), 15, 12));
  const type: 'GELIR' | 'GIDER' | undefined =
    params.tur === 'GELIR' || params.tur === 'GIDER' ? params.tur : undefined;
  let dateRange: { gte: Date; lt: Date } | undefined;
  if (params.donem === 'today') { const range = donemAraligi('gun'); dateRange = { gte: range.start, lt: range.end }; }
  if (params.donem === 'week') { const range = donemAraligi('hafta'); dateRange = { gte: range.start, lt: range.end }; }
  if (params.donem === 'month') { const range = donemAraligi('ay'); dateRange = { gte: range.start, lt: range.end }; }
  if (params.donem === 'year') { const range = donemAraligi('yil'); dateRange = { gte: range.start, lt: range.end }; }
  if (dateRange) {
    const periodEnd = new Date(dateRange.lt.getTime() - 86_400_000);
    if (periodEnd > throughDate) throughDate = periodEnd;
  }
  throughDate = new Date(Math.min(throughDate.getTime(), now.getTime()));
  await generateDueRecurringTransactions(throughDate, session.user.id, { revalidate: false });
  const todayEnd = donemAraligi('gun', 0, now).end;
  const dateUpperBound = dateRange
    ? new Date(Math.min(dateRange.lt.getTime(), todayEnd.getTime()))
    : todayEnd;
  const whereBase = {
    userId: session.user.id,
    deletedAt: null,
    ...(categoryId ? { categoryId } : {}),
    ...(type ? { type } : {}),
    date: {
      ...(dateRange ? { gte: dateRange.gte } : {}),
      lt: dateUpperBound,
    },
  };

  const [categories, transactions, recurringRules] = await Promise.all([
    db.category.findMany({
      where: { userId: session.user.id, isHidden: false },
      orderBy: [{ type: 'asc' }, { name: 'asc' }],
      select: { id: true, name: true, type: true, color: true, icon: true, isDefault: true },
    }),
    db.transaction.findMany({
      where: whereBase,
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      take: 50,
      select: {
        id: true,
        amount: true,
        type: true,
        date: true,
        description: true,
        note: true,
        categoryId: true,
        category: { select: { id: true, name: true, color: true, icon: true } },
      },
    }),
    db.recurringRule.findMany({
      where: { userId: session.user.id },
      orderBy: [{ active: 'desc' }, { nextDate: 'asc' }],
      select: {
        id: true,
        name: true,
        amount: true,
        type: true,
        categoryId: true,
        frequency: true,
        startDate: true,
        endDate: true,
        active: true,
      },
    }),
  ]);

  return (
    <main id="icerik" className="transactions-page">
      <TransactionManager
        initialCategories={categories}
        initialTransactions={transactions.map((transaction) => ({
          id: transaction.id,
          amount: Number(transaction.amount),
          type: transaction.type,
          date: transaction.date.toISOString().slice(0, 10),
          description: transaction.description,
          note: transaction.note,
          categoryId: transaction.categoryId,
          category: transaction.category,
        }))}
        initialRecurringRules={recurringRules.map((rule) => ({
          id: rule.id,
          name: rule.name,
          amount: Number(rule.amount),
          type: rule.type,
          categoryId: rule.categoryId,
          frequency: rule.frequency,
          startDate: rule.startDate.toISOString().slice(0, 10),
          endDate: rule.endDate?.toISOString().slice(0, 10) ?? null,
          active: rule.active,
        }))}
      />
    </main>
  );
}
