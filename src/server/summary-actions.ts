'use server';

import { unstable_cache } from 'next/cache';
import { z } from 'zod';
import { donemAraligi, type DonemTuru } from '@/lib/donem';
import { db } from '@/server/db';
import { requireUser } from '@/server/auth';

export type OzetKategori = {
  id: string | null;
  name: string;
  color: string;
  icon: string;
  amount: number;
  count: number;
  percent: number;
};

export type OzetSonucu = {
  income: number;
  expense: number;
  difference: number;
  savingsRate: number;
  categories: OzetKategori[];
  previousExpense: number;
  recentTransactions: Array<{
    id: string;
    amount: number;
    type: 'GELIR' | 'GIDER';
    date: string;
    description: string | null;
    category: { name: string; color: string; icon: string } | null;
  }>;
};

const summaryPeriodSchema = z.object({
  period: z.enum(['gun', 'hafta', 'ay', 'yil']),
  offset: z.number().int().min(-120).max(120),
});

async function calculateSummary(userId: string, period: DonemTuru, offset: number): Promise<OzetSonucu> {
  const range = donemAraligi(period, offset);
  const previousRange = donemAraligi(period, offset - 1);
  const baseWhere = {
    userId,
    deletedAt: null,
    date: { gte: range.start, lt: range.end },
  };

  const [income, expense, previousExpense, grouped, recent] = await Promise.all([
    db.transaction.aggregate({ where: { ...baseWhere, type: 'GELIR' }, _sum: { amount: true } }),
    db.transaction.aggregate({ where: { ...baseWhere, type: 'GIDER' }, _sum: { amount: true } }),
    db.transaction.aggregate({
      where: { userId, deletedAt: null, type: 'GIDER', date: { gte: previousRange.start, lt: previousRange.end } },
      _sum: { amount: true },
    }),
    db.transaction.groupBy({
      by: ['categoryId'],
      where: { ...baseWhere, type: 'GIDER' },
      _sum: { amount: true },
      _count: { _all: true },
      orderBy: { _sum: { amount: 'desc' } },
    }),
    db.transaction.findMany({
      where: { userId, deletedAt: null },
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      take: 5,
      select: {
        id: true,
        amount: true,
        type: true,
        date: true,
        description: true,
        category: { select: { name: true, color: true, icon: true } },
      },
    }),
  ]);

  const expenseAmount = expense._sum.amount ? Number(expense._sum.amount) : 0;
  const incomeAmount = income._sum.amount ? Number(income._sum.amount) : 0;
  const previousExpenseAmount = previousExpense._sum.amount ? Number(previousExpense._sum.amount) : 0;
  const categoryIds = grouped.map((item) => item.categoryId).filter((id): id is string => Boolean(id));
  const categories = categoryIds.length
    ? await db.category.findMany({
        where: { id: { in: categoryIds }, userId },
        select: { id: true, name: true, color: true, icon: true },
      })
    : [];
  const categoryById = new Map(categories.map((category) => [category.id, category]));

  const categoryList = grouped.map((item) => {
    const category = item.categoryId ? categoryById.get(item.categoryId) : undefined;
    const amount = item._sum.amount ? Number(item._sum.amount) : 0;
    return {
      id: item.categoryId,
      name: category?.name ?? 'Diğer',
      color: category?.color ?? '#64748B',
      icon: category?.icon ?? 'circle',
      amount,
      count: item._count._all,
      percent: expenseAmount > 0 ? Math.round((amount / expenseAmount) * 100) : 0,
    };
  });

  return {
    income: incomeAmount,
    expense: expenseAmount,
    difference: incomeAmount - expenseAmount,
    savingsRate: incomeAmount > 0 ? Math.round(((incomeAmount - expenseAmount) / incomeAmount) * 100) : 0,
    categories: categoryList,
    previousExpense: previousExpenseAmount,
    recentTransactions: recent.map((transaction) => ({
      id: transaction.id,
      amount: Number(transaction.amount),
      type: transaction.type,
      date: transaction.date.toISOString().slice(0, 10),
      description: transaction.description,
      category: transaction.category,
    })),
  };
}

export async function getSummary(input: unknown, fresh = false): Promise<OzetSonucu | null> {
  const session = await requireUser();
  const parsed = summaryPeriodSchema.safeParse(input);
  if (!parsed.success) return null;
  if (fresh) return calculateSummary(session.user.id, parsed.data.period, parsed.data.offset);

  const cached = unstable_cache(
    (userId: string, period: DonemTuru, offset: number) => calculateSummary(userId, period, offset),
    ['finasist-summary'],
    { tags: [`summary:${session.user.id}`], revalidate: 60 },
  );
  return cached(session.user.id, parsed.data.period, parsed.data.offset);
}
