'use server';

import { unstable_cache } from 'next/cache';
import { requireUser } from '@/server/auth';
import { db } from '@/server/db';
import {
  acilDurumFonuAy,
  borcYukuSeviyesi,
  hesaplaAySonuBakiyesi,
  hesaplaGelirTahmini,
  hesaplaGiderTahmini,
  riskAnalizi,
  type AyliVeri,
  type RiskSeviye,
  type TahminAraligi,
} from '@/server/tahmin/pure';

export type TahminSonucu = {
  hasEnoughData: boolean;
  income: TahminAraligi | null;
  expense: TahminAraligi | null;
  endingBalance: ReturnType<typeof hesaplaAySonuBakiyesi> | null;
  debtRatio: number;
  emergencyMonths: number | null;
  riskLevel: RiskSeviye;
  riskReasons: string[];
  upcomingPayments: Array<{ id: string; title: string; amount: number; dueDate: string }>;
};

function monthKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
}

function weeklyPaymentName(payments: Array<{ dueDate: Date }>, now: Date) {
  const end = new Date(now);
  end.setMonth(end.getMonth() + 1);
  const counts = new Map<string, number>();
  for (const payment of payments) {
    if (payment.dueDate < now || payment.dueDate >= end) continue;
    const weekStart = new Date(payment.dueDate);
    weekStart.setHours(0, 0, 0, 0);
    weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
    const key = weekStart.toISOString().slice(0, 10);
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  const peak = Math.max(0, ...counts.values());
  return peak >= 3
    ? 'Bu ay aynı hafta içinde 3 veya daha fazla ödeme yoğunluğu olabilir.'
    : peak >= 2
      ? 'Bu ay aynı hafta içinde birden fazla ödeme olabilir.'
      : '';
}

async function calculateForecast(userId: string, now: Date): Promise<TahminSonucu> {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  start.setMonth(start.getMonth() - 5);
  start.setDate(1);

  const end = new Date(now);
  end.setHours(0, 0, 0, 0);
  end.setMonth(end.getMonth() + 1);
  end.setDate(1);

  const [transactions, recurringExpenses, installments, reminders, debts, savingsGoals] = await Promise.all([
    db.transaction.findMany({
      where: { userId, deletedAt: null, date: { gte: start, lt: end } },
      select: { amount: true, type: true, date: true },
      orderBy: { date: 'asc' },
    }),
    db.recurringRule.findMany({
      where: { userId, active: true, type: 'GIDER' },
      select: { id: true, name: true, amount: true, frequency: true },
    }),
    db.installment.findMany({
      where: { userId, paidAt: null, dueDate: { gte: now, lt: end } },
      select: { id: true, amount: true, dueDate: true, debt: { select: { name: true } } },
      orderBy: { dueDate: 'asc' },
      take: 20,
    }),
    db.paymentReminder.findMany({
      where: { userId, paidAt: null, dueDate: { gte: now, lt: end } },
      select: { id: true, title: true, amount: true, dueDate: true },
      orderBy: { dueDate: 'asc' },
      take: 20,
    }),
    db.debt.findMany({
      where: { userId, status: 'ACIK' },
      select: { monthlyAmount: true },
    }),
    db.savingsGoal.findMany({
      where: { userId },
      select: { savedAmount: true },
    }),
  ]);

  const monthlyMap = new Map<string, AyliVeri>();
  for (const transaction of transactions) {
    const key = monthKey(transaction.date);
    const entry = monthlyMap.get(key) ?? { month: key, income: 0, expense: 0 };
    const amount = Number(transaction.amount);
    if (transaction.type === 'GELIR') entry.income += amount;
    else entry.expense += amount;
    monthlyMap.set(key, entry);
  }
  const monthlyData = [...monthlyMap.values()].sort((a, b) => a.month.localeCompare(b.month));
  const transactionMonths = new Set(transactions.map((item) => monthKey(item.date)));
  const hasEnoughData = transactionMonths.size >= 2;

  const monthlyRecurringIncome = await db.recurringRule.findMany({
    where: { userId, active: true, type: 'GELIR' },
    select: { amount: true, frequency: true },
  });
  const regularIncome = monthlyRecurringIncome.reduce((sum, item) => {
    if (item.frequency === 'GUNLUK') return sum + Number(item.amount) * 30;
    if (item.frequency === 'HAFTALIK') return sum + Number(item.amount) * 52 / 12;
    if (item.frequency === 'YILLIK') return sum + Number(item.amount) / 12;
    return sum + Number(item.amount);
  }, 0);

  const knownFixedExpenses = recurringExpenses.reduce((sum, item) => {
    if (item.frequency === 'GUNLUK') return sum + Number(item.amount) * 30;
    if (item.frequency === 'HAFTALIK') return sum + Number(item.amount) * 52 / 12;
    if (item.frequency === 'YILLIK') return sum + Number(item.amount) / 12;
    return sum + Number(item.amount);
  }, 0);

  const totalSavings = savingsGoals.reduce((sum, item) => sum + Number(item.savedAmount), 0);
  const currentBalance = monthlyData.reduce(
    (balance, item) => balance + item.income - item.expense,
    0,
  );
  const upcomingPayments = [
    ...installments.map((item) => ({
      id: item.id,
      title: item.debt.name,
      amount: Number(item.amount),
      dueDate: item.dueDate,
    })),
    ...reminders.map((item) => ({
      id: item.id,
      title: item.title,
      amount: Number(item.amount ?? 0),
      dueDate: item.dueDate,
    })),
  ].sort((a, b) => a.dueDate.getTime() - b.dueDate.getTime());
  const upcomingTotal = upcomingPayments.reduce((sum, item) => sum + item.amount, 0);

  if (!hasEnoughData) {
    return {
      hasEnoughData: false,
      income: null,
      expense: null,
      endingBalance: null,
      debtRatio: 0,
      emergencyMonths: null,
      riskLevel: 'Dusuk',
      riskReasons: ['Daha fazla veri gerekli'],
      upcomingPayments: upcomingPayments.map((item) => ({
        id: item.id,
        title: item.title,
        amount: item.amount,
        dueDate: item.dueDate.toISOString(),
      })),
    };
  }

  const income = hesaplaGelirTahmini({ monthlyData, regularIncome });
  const expense = hesaplaGiderTahmini({ monthlyData, knownFixedExpenses });
  const endingBalance = hesaplaAySonuBakiyesi({
    currentBalance,
    income,
    expense,
    upcomingPayments: upcomingTotal,
  });
  const monthlyInstallments = debts.reduce((sum, item) => sum + Number(item.monthlyAmount), 0);
  const debt = borcYukuSeviyesi(monthlyInstallments, income.likely);
  const emergencyMonths = acilDurumFonuAy(expense.likely, totalSavings);
  const concentratedReason = weeklyPaymentName(upcomingPayments, now);
  const risk = riskAnalizi({
    debtLevel: debt.level,
    debtReason: debt.reason,
    endingBalanceLikely: endingBalance.likely,
    emergencyMonths,
    concentratedPayment: concentratedReason.length > 0,
    concentratedPaymentReason: concentratedReason,
  });
  if (risk.level !== 'Dusuk') {
    const weekStart = new Date(now);
    weekStart.setHours(0, 0, 0, 0);
    weekStart.setDate(weekStart.getDate() - ((weekStart.getDay() + 6) % 7));
    await db.paymentReminder.upsert({
      where: {
        userId_sourceKey: {
          userId,
          sourceKey: `forecast-risk:${weekStart.toISOString().slice(0, 10)}`,
        },
      },
      create: {
        userId,
        title: 'Finansal risk uyarısı',
        dueDate: weekStart,
        notifyAt: now,
        sourceKey: `forecast-risk:${weekStart.toISOString().slice(0, 10)}`,
        channel: 'IN_APP',
      },
      update: {},
    });
  }

  return {
    hasEnoughData: true,
    income,
    expense,
    endingBalance,
    debtRatio: debt.ratio,
    emergencyMonths,
    riskLevel: risk.level,
    riskReasons: risk.reasons,
    upcomingPayments: upcomingPayments.map((item) => ({
      id: item.id,
      title: item.title,
      amount: item.amount,
      dueDate: item.dueDate.toISOString(),
    })),
  };
}

export async function getForecast(): Promise<TahminSonucu> {
  const session = await requireUser();
  const cached = unstable_cache(
    (userId: string, now: Date) => calculateForecast(userId, now),
    ['finasist-forecast'],
    { tags: [`forecast:${session.user.id}`], revalidate: 300 },
  );
  return cached(session.user.id, new Date());
}
