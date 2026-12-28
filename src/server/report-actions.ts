'use server';

import { unstable_cache } from 'next/cache';
import { z } from 'zod';
import { Prisma } from '@/generated/prisma/client';
import { requireUser } from '@/server/auth';
import { db } from '@/server/db';
import { donemAraligi, donemEtiketi, type DonemTuru } from '@/lib/donem';

export type ReportTrendPoint = { label: string; income: number; expense: number };
export type ReportCategory = {
  name: string;
  amount: number;
  count: number;
  percent: number;
  color: string;
};
export type ReportBudget = { name: string; limit: number; spent: number; percent: number };

export type ReportResult = {
  periodLabel: string;
  start: string;
  end: string;
  income: number;
  expense: number;
  net: number;
  categories: ReportCategory[];
  trend: ReportTrendPoint[];
  netSavings: ReportTrendPoint[];
  debtRemaining: number;
  debtMonthly: number;
  debtOverdue: number;
  debtSchedule: Array<{ name: string; dueDate: string; amount: number; paid: boolean }>;
  budgets: ReportBudget[];
  insights: string[];
};

const reportSchema = z.object({
  period: z.enum(['gun', 'hafta', 'ay', 'yil', 'ozel']),
  offset: z.number().int().min(-120).max(120).optional(),
  start: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  end: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
});

function utcDate(value: string) {
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) || date.toISOString().slice(0, 10) !== value ? null : date;
}

function periodRange(input: z.infer<typeof reportSchema>) {
  if (input.period === 'ozel') {
    if (!input.start || !input.end) return null;
    const start = utcDate(input.start);
    const inclusiveEnd = utcDate(input.end);
    if (!start || !inclusiveEnd || inclusiveEnd < start) return null;
    const end = new Date(inclusiveEnd.getTime() + 86_400_000);
    const maxEnd = new Date(start);
    maxEnd.setUTCFullYear(maxEnd.getUTCFullYear() + 10);
    if (end > maxEnd) return null;
    return { start, end, label: `${input.start} - ${input.end}` };
  }
  const period = input.period as DonemTuru;
  const range = donemAraligi(period, input.offset ?? 0);
  return { ...range, label: donemEtiketi(period, input.offset ?? 0) };
}

async function calculateReport(
  userId: string,
  input: z.infer<typeof reportSchema>,
): Promise<ReportResult | null> {
  const range = periodRange(input);
  if (!range) return null;

  const baseWhere = {
    userId,
    deletedAt: null,
    date: { gte: range.start, lt: range.end },
  };
  const yearly = (range.end.getTime() - range.start.getTime()) / 86_400_000 > 366;
  const todayStart = donemAraligi('gun').start;
  const overdueEnd = range.end < todayStart ? range.end : todayStart;
  const [
    income,
    expense,
    grouped,
    trendRows,
    openDebtBalance,
    installmentTotals,
    overdueCount,
    scheduleRows,
    budgets,
  ] = await Promise.all([
    db.transaction.aggregate({ where: { ...baseWhere, type: 'GELIR' }, _sum: { amount: true } }),
    db.transaction.aggregate({ where: { ...baseWhere, type: 'GIDER' }, _sum: { amount: true } }),
    db.transaction.groupBy({
      by: ['categoryId'],
      where: { ...baseWhere, type: 'GIDER' },
      _sum: { amount: true },
      _count: { _all: true },
      orderBy: { _sum: { amount: 'desc' } },
    }),
    db.$queryRaw<Array<{ period: Date; type: 'GELIR' | 'GIDER'; amount: bigint }>>(Prisma.sql`
      SELECT date_trunc(${yearly ? 'year' : 'month'}, "date") AS "period",
             "type",
             SUM("amount") AS "amount"
      FROM "Transaction"
      WHERE "userId" = ${userId}
        AND "deletedAt" IS NULL
        AND "date" >= ${range.start}
        AND "date" < ${range.end}
      GROUP BY 1, 2
      ORDER BY "period" ASC
    `),
    db.debt.aggregate({
      where: {
        userId,
        status: 'ACIK',
        createdAt: { gte: range.start, lt: range.end },
      },
      _sum: { outstanding: true },
    }),
    db.installment.aggregate({
      where: {
        userId,
        paidAt: null,
        dueDate: { gte: range.start, lt: range.end },
        debt: { is: { userId, status: 'ACIK' } },
      },
      _sum: { amount: true },
    }),
    overdueEnd > range.start
      ? db.installment.count({
          where: {
            userId,
            paidAt: null,
            dueDate: { gte: range.start, lt: overdueEnd },
            debt: { is: { userId, status: 'ACIK' } },
          },
        })
      : Promise.resolve(0),
    db.installment.findMany({
      where: {
        userId,
        dueDate: { gte: range.start, lt: range.end },
        debt: { is: { userId, status: 'ACIK' } },
      },
      orderBy: [{ dueDate: 'asc' }, { createdAt: 'asc' }],
      take: 30,
      include: { debt: { select: { name: true } } },
    }),
    db.budget.findMany({
      where: { userId, periodStart: { lt: range.end }, periodEnd: { gt: range.start } },
      include: { category: { select: { id: true, name: true } } },
      orderBy: { periodStart: 'asc' },
    }),
  ]);

  const incomeAmount = Number(income._sum.amount ?? 0);
  const expenseAmount = Number(expense._sum.amount ?? 0);
  const categoryIds = grouped
    .map((item) => item.categoryId)
    .filter((id): id is string => Boolean(id));
  const categoryRows = categoryIds.length
    ? await db.category.findMany({
        where: { userId, id: { in: categoryIds } },
        select: { id: true, name: true, color: true },
      })
    : [];
  const categoryById = new Map(categoryRows.map((item) => [item.id, item]));
  const rawCategories = grouped.map((item) => {
    const amount = Number(item._sum.amount ?? 0);
    const category = item.categoryId ? categoryById.get(item.categoryId) : undefined;
    return {
      name: category?.name ?? 'Diğer',
      amount,
      count: item._count._all,
      percent: expenseAmount > 0 ? Math.round((amount / expenseAmount) * 100) : 0,
      color: category?.color ?? '#64748B',
    };
  });
  const topCategories = rawCategories.slice(0, 6);
  const otherAmount = rawCategories.slice(6).reduce((sum, item) => sum + item.amount, 0);
  if (otherAmount > 0) {
    topCategories.push({
      name: 'Diğer',
      amount: otherAmount,
      count: rawCategories.slice(6).reduce((sum, item) => sum + item.count, 0),
      percent: expenseAmount > 0 ? Math.round((otherAmount / expenseAmount) * 100) : 0,
      color: '#94A3B8',
    });
  }

  const trendMap = new Map<string, ReportTrendPoint>();
  for (const transaction of trendRows) {
    const date = transaction.period;
    const key = yearly
      ? String(date.getUTCFullYear())
      : `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`;
    const label = yearly
      ? key
      : new Intl.DateTimeFormat('tr-TR', {
          timeZone: 'UTC',
          month: 'short',
          year: 'numeric',
        }).format(date);
    const point = trendMap.get(key) ?? { label, income: 0, expense: 0 };
    if (transaction.type === 'GELIR') point.income += Number(transaction.amount);
    else point.expense += Number(transaction.amount);
    trendMap.set(key, point);
  }
  const trend: ReportTrendPoint[] = [];
  const cursor = new Date(
    Date.UTC(range.start.getUTCFullYear(), yearly ? 0 : range.start.getUTCMonth(), 1),
  );
  while (cursor < range.end) {
    const key = yearly
      ? String(cursor.getUTCFullYear())
      : `${cursor.getUTCFullYear()}-${String(cursor.getUTCMonth() + 1).padStart(2, '0')}`;
    const label = yearly
      ? key
      : new Intl.DateTimeFormat('tr-TR', {
          timeZone: 'UTC',
          month: 'short',
          year: 'numeric',
        }).format(cursor);
    trend.push(trendMap.get(key) ?? { label, income: 0, expense: 0 });
    if (yearly) cursor.setUTCFullYear(cursor.getUTCFullYear() + 1);
    else cursor.setUTCMonth(cursor.getUTCMonth() + 1);
  }
  let running = 0;
  const netSavings = trend.map((point) => {
    running += point.income - point.expense;
    return { label: point.label, income: running, expense: 0 };
  });

  const debtRemaining = Number(installmentTotals._sum.amount ?? 0);
  const debtMonthly = Number(installmentTotals._sum.amount ?? 0);
  const debtSchedule = scheduleRows.map((item) => ({
    name: item.debt.name,
    dueDate: item.dueDate.toISOString().slice(0, 10),
    amount: Number(item.amount),
    paid: Boolean(item.paidAt),
  }));
  const debtOverdue = overdueCount;

  const budgetRows = await Promise.all(
    budgets.map(async (budget): Promise<ReportBudget> => {
      const budgetStart = budget.periodStart > range.start ? budget.periodStart : range.start;
      const budgetEnd = budget.periodEnd < range.end ? budget.periodEnd : range.end;
      const spentRows = await db.transaction.aggregate({
        where: {
          userId,
          deletedAt: null,
          type: 'GIDER',
          categoryId: budget.categoryId ?? undefined,
          date: { gte: budgetStart, lt: budgetEnd },
        },
        _sum: { amount: true },
      });
      const limit = Number(budget.limit);
      const spent = Number(spentRows._sum.amount ?? 0);
      return {
        name: budget.category?.name ?? budget.name,
        limit,
        spent,
        percent: limit > 0 ? Math.round((spent / limit) * 100) : 0,
      };
    }),
  );

  const highest = topCategories[0];
  const insights = [
    expenseAmount === 0
      ? 'Bu dönemde gider kaydı bulunmuyor.'
      : `${highest?.name ?? 'Diğer'} en yüksek gider kategorisi; toplamın %${highest?.percent ?? 0}'ini oluşturuyor.`,
    incomeAmount > 0
      ? `Net farkınız ${new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format((incomeAmount - expenseAmount) / 100)}.`
      : 'Bu dönemde gelir kaydı bulunmuyor.',
    debtRemaining > 0
      ? `Açık borç bakiyesi ${new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(debtRemaining / 100)}.`
      : 'Açık borç bakiyesi bulunmuyor.',
  ];

  return {
    periodLabel: range.label,
    start: range.start.toISOString().slice(0, 10),
    end: new Date(range.end.getTime() - 86_400_000).toISOString().slice(0, 10),
    income: incomeAmount,
    expense: expenseAmount,
    net: incomeAmount - expenseAmount,
    categories: topCategories,
    trend,
    netSavings,
    debtRemaining,
    debtMonthly,
    debtOverdue,
    debtSchedule,
    budgets: budgetRows,
    insights,
  };
}

export async function getReport(input: unknown): Promise<ReportResult | null> {
  const session = await requireUser();
  const parsed = reportSchema.safeParse(input);
  if (!parsed.success) return null;
  const range = periodRange(parsed.data);
  if (!range) return null;
  const cacheKey = `${parsed.data.period}:${parsed.data.offset ?? 0}:${parsed.data.start ?? ''}:${parsed.data.end ?? ''}`;
  const cached = unstable_cache(
    (userId: string) => calculateReport(userId, parsed.data),
    ['finasist-report', cacheKey],
    { tags: [`report:${session.user.id}`], revalidate: 60 },
  );
  return cached(session.user.id);
}