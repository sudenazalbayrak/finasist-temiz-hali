import { requireUser } from '@/server/auth';
import { db } from '@/server/db';
import { PaymentCalendar, type PaymentItem } from '@/components/payment-calendar';
import { donemAraligi } from '@/lib/donem';
import { generateDueRecurringTransactions } from '@/server/recurring-generator';
import { syncDueInstallmentExpenses } from '@/server/debt-sync';

export default async function PaymentsPage() {
  const session = await requireUser();
  await syncDueInstallmentExpenses(session.user.id, { revalidate: false });
  const currentMonth = donemAraligi('ay').start;
  await generateDueRecurringTransactions(
    new Date(Date.UTC(currentMonth.getUTCFullYear(), currentMonth.getUTCMonth(), 15, 12)),
    session.user.id,
    { revalidate: false },
  );
  const { end } = donemAraligi('ay');
  const [installments, recurring, user, recurringTransactions] = await Promise.all([
    db.installment.findMany({
      where: { userId: session.user.id, paidAt: null },
      include: { debt: { select: { name: true } } },
      orderBy: { dueDate: 'asc' },
    }),
    db.recurringRule.findMany({
      where: { userId: session.user.id, active: true, type: 'GIDER' },
      orderBy: { nextDate: 'asc' },
    }),
    db.user.findUnique({
      where: { id: session.user.id },
      select: { inAppNotifications: true, emailNotifications: true, reminderDays: true, quietHoursStart: true, quietHoursEnd: true },
    }),
    db.transaction.findMany({
      where: {
        userId: session.user.id,
        deletedAt: null,
        type: 'GIDER',
        recurringId: { not: null },
        date: { lt: end },
      },
      select: { recurringId: true, date: true, description: true, amount: true },
    }),
  ]);
  const payments: PaymentItem[] = [
    ...installments.map((item) => ({
      id: item.id,
      title: item.debt.name,
      amount: Number(item.amount),
      dueDate: item.dueDate.toISOString().slice(0, 10),
      kind: 'TAKSIT' as const,
      paid: Boolean(item.paidAt),
    })),
    ...recurringTransactions.flatMap((item) => {
      if (!item.recurringId) return [];
      const rule = recurring.find((candidate) => candidate.id === item.recurringId);
      return [{
        id: item.recurringId,
        title: item.description ?? rule?.name ?? 'Tekrarlayan ödeme',
        amount: Number(item.amount),
        dueDate: item.date.toISOString().slice(0, 10),
        kind: 'TEKRARLAYAN' as const,
        paid: true,
        automatic: true,
      }];
    }),
    ...recurring
      .filter((item) =>
        (!item.endDate || item.nextDate <= item.endDate) &&
        !recurringTransactions.some((transaction) =>
          transaction.recurringId === item.id &&
          transaction.date.toISOString().slice(0, 10) === item.nextDate.toISOString().slice(0, 10),
        ),
      )
      .map((item) => ({
        id: item.id,
        title: item.name,
        amount: Number(item.amount),
        dueDate: item.nextDate.toISOString().slice(0, 10),
        kind: 'TEKRARLAYAN' as const,
        paid: false,
      })),
  ];
  return (
    <main id="icerik" className="payments-page">
      <PaymentCalendar
        initialPayments={payments}
        preferences={{
          inApp: user?.inAppNotifications ?? true,
          email: user?.emailNotifications ?? true,
          reminderDays: user?.reminderDays ?? [7, 3, 1, 0],
          quietStart: user?.quietHoursStart ?? null,
          quietEnd: user?.quietHoursEnd ?? null,
        }}
      />
    </main>
  );
}
