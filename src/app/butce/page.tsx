import { requireUser } from '@/server/auth';
import { db } from '@/server/db';
import { ensureDefaultCategories } from '@/server/transaction-actions';
import { getBudgetOverview } from '@/server/budget-actions';
import { getSavingsGuidance } from '@/server/savings-guidance-actions';
import { BudgetManager } from '@/components/budget-manager';
import { SavingsGuidanceManager } from '@/components/savings-guidance-manager';
import { generateDueRecurringTransactions } from '@/server/recurring-generator';
import { donemAraligi } from '@/lib/donem';
import { syncDueInstallmentExpenses } from '@/server/debt-sync';

export default async function BudgetPage() {
  const session = await requireUser();
  await ensureDefaultCategories();
  await syncDueInstallmentExpenses(session.user.id, { revalidate: false });
  const currentMonth = donemAraligi('ay').start;
  await generateDueRecurringTransactions(
    new Date(Date.UTC(currentMonth.getUTCFullYear(), currentMonth.getUTCMonth(), 15, 12)),
    session.user.id,
    { revalidate: false },
  );
  const [overview, categories, initialGuidance] = await Promise.all([
    getBudgetOverview(),
    db.category.findMany({
      where: { userId: session.user.id, isHidden: false, type: 'GIDER' },
      orderBy: { name: 'asc' },
      select: { id: true, name: true, color: true },
    }),
    getSavingsGuidance({ answers: [1, 1, 1, 1, 1] }),
  ]);

  return (
    <main id="icerik" className="budget-page">
      <BudgetManager
        initialOverview={overview}
        initialCategories={categories}
      />
      <SavingsGuidanceManager initialGuidance={initialGuidance} />
    </main>
  );
}
