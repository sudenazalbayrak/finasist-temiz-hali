import { DebtManager } from '@/components/debt-manager';
import { requireUser } from '@/server/auth';
import { db } from '@/server/db';
import { donemAraligi } from '@/lib/donem';
import { syncDueInstallmentExpenses } from '@/server/debt-sync';

export default async function DebtsPage() {
  const session = await requireUser();
  await syncDueInstallmentExpenses(session.user.id, { revalidate: false });
  const now = new Date();
  const month = donemAraligi('ay');
  const [debts, income] = await Promise.all([
    db.debt.findMany({
      where: { userId: session.user.id },
      orderBy: [{ status: 'asc' }, { dueDate: 'asc' }],
      include: {
        installments: {
          orderBy: { dueDate: 'asc' },
          select: { id: true, amount: true, dueDate: true, paidAt: true },
        },
      },
    }),
    db.transaction.aggregate({
      where: {
        userId: session.user.id,
        deletedAt: null,
        type: 'GELIR',
        date: { gte: month.start, lt: month.end },
      },
      _sum: { amount: true },
    }),
  ]);

  const monthlyIncome = Number(income._sum.amount ?? BigInt(0));
  const allInstallments = debts.flatMap((debt) => debt.installments);
  const monthlyDue = allInstallments
    .filter((item) => !item.paidAt && item.dueDate >= month.start && item.dueDate < month.end)
    .reduce((sum, item) => sum + Number(item.amount), 0);
  const monthlyPaid = allInstallments
    .filter((item) => item.paidAt && item.paidAt >= month.start && item.paidAt < month.end)
    .reduce((sum, item) => sum + Number(item.amount), 0);
  const remaining = debts
    .filter((debt) => debt.status !== 'ODENDI')
    .reduce((sum, debt) => sum + Number(debt.outstanding), 0);
  const overdueCount = allInstallments.filter((item) => !item.paidAt && item.dueDate < now).length;
  const debtRatio = monthlyIncome > 0 ? Math.round((monthlyDue / monthlyIncome) * 100) : 0;

  return (
    <main id="icerik" className="debts-page">
      <DebtManager
        initialDebts={debts.map((debt) => ({
          id: debt.id,
          name: debt.name,
          type: debt.type,
          principal: Number(debt.principal),
          outstanding: Number(debt.outstanding),
          creditor: debt.creditor,
          dueDate: debt.dueDate?.toISOString().slice(0, 10) ?? null,
          installmentCount: debt.installmentCount,
          monthlyAmount: Number(debt.monthlyAmount),
          interestRate: debt.interestRate ? Number(debt.interestRate) : null,
          restructuringNote: debt.restructuringNote,
          note: debt.note,
          status: debt.status,
          installments: debt.installments.map((item) => ({
            id: item.id,
            amount: Number(item.amount),
            dueDate: item.dueDate.toISOString().slice(0, 10),
            paidAt: item.paidAt?.toISOString() ?? null,
          })),
        }))}
        summary={{
          remaining,
          monthlyDue,
          monthlyPaid,
          overdueCount,
          debtRatio,
        }}
      />
    </main>
  );
}
