'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireUser } from '@/server/auth';
import { db } from '@/server/db';
import {
  detectAnomalies,
  formatTryKurus,
  generateRuleInsights,
  insightCardSchema,
  validateInsightNumbers,
  type InsightCard,
  type InsightCategory,
  type InsightTransaction,
} from '@/lib/insight';
import { donemAraligi } from '@/lib/donem';

export type InsightView = {
  id: string;
  kind: string;
  title: string;
  description: string;
  metric: string;
  recommendation: string;
  source: string;
  helpful: boolean | null;
};

const refreshSchema = z.object({ period: z.enum(['ay', 'yil']).default('ay') });

function turkeyDateKey(date = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Europe/Istanbul',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date);
}

export async function getInsights(limit = 5): Promise<InsightView[]> {
  const session = await requireUser();
  const records = await db.aiInsight.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: 'desc' },
    take: Math.max(1, Math.min(limit, 5)),
  });
  return records.map((record) => ({
    id: record.id,
    kind: record.kind,
    title: record.title,
    description: record.description || record.content,
    metric: record.metric,
    recommendation: record.recommendation,
    source: record.source,
    helpful: record.helpful,
  }));
}

async function calculateCards(
  userId: string,
  period: 'ay' | 'yil',
): Promise<{ cards: InsightCard[]; start: Date; end: Date }> {
  const range = donemAraligi(period);
  const previousRange = donemAraligi(period, -1);
  const [transactions, previousExpense, recurring] = await Promise.all([
    db.transaction.findMany({
      where: {
        userId,
        deletedAt: null,
        type: 'GIDER',
        date: { gte: range.start, lt: range.end },
      },
      select: { amount: true, date: true, category: { select: { name: true } } },
    }),
    db.transaction.aggregate({
      where: {
        userId,
        deletedAt: null,
        type: 'GIDER',
        date: { gte: previousRange.start, lt: previousRange.end },
      },
      _sum: { amount: true },
    }),
    db.recurringRule.findMany({
      where: { userId, active: true, type: 'GIDER' },
      select: { name: true, amount: true },
    }),
  ]);

  const expenseTransactions: InsightTransaction[] = transactions.map((item) => ({
    amount: Number(item.amount),
    date: item.date,
    categoryName: item.category?.name ?? 'Diğer',
  }));
  const categoryMap = new Map<string, InsightCategory>();
  for (const item of expenseTransactions) {
    const existing = categoryMap.get(item.categoryName);
    categoryMap.set(
      item.categoryName,
      existing
        ? {
            name: item.categoryName,
            amount: existing.amount + item.amount,
            count: existing.count + 1,
          }
        : { name: item.categoryName, amount: item.amount, count: 1 },
    );
  }
  const categories = [...categoryMap.values()].sort((a, b) => b.amount - a.amount);
  const currentExpense = expenseTransactions.reduce((sum, item) => sum + item.amount, 0);
  const oldestDate = expenseTransactions.length
    ? new Date(Math.min(...expenseTransactions.map((item) => item.date.getTime())))
    : null;
  const newestDate = expenseTransactions.length
    ? new Date(Math.max(...expenseTransactions.map((item) => item.date.getTime())))
    : null;
  const dataSpanDays =
    oldestDate && newestDate ? (newestDate.getTime() - oldestDate.getTime()) / 86_400_000 : 0;
  const generated = generateRuleInsights({
    currentExpense,
    previousExpense: previousExpense._sum.amount ? Number(previousExpense._sum.amount) : 0,
    categories,
    anomalies: detectAnomalies(expenseTransactions),
    hasEnoughData: expenseTransactions.length >= 1 && dataSpanDays >= 1,
    subscriptions: recurring.map((item) => ({ name: item.name, amount: Number(item.amount) })),
  });
  const allowedMetrics = new Set([
    'Yetersiz veri',
    ...categories.map((category) => formatTryKurus(category.amount)),
    ...detectAnomalies(expenseTransactions).map((item) => formatTryKurus(item.amount)),
    ...recurring.map((item) => formatTryKurus(Number(item.amount))),
  ]);
  const previousExpenseAmount = previousExpense._sum.amount
    ? Number(previousExpense._sum.amount)
    : 0;
  if (previousExpenseAmount > 0) {
    const change = Math.round(
      ((currentExpense - previousExpenseAmount) / previousExpenseAmount) * 100,
    );
    allowedMetrics.add(`${change >= 0 ? '+' : '-'}%${Math.abs(change)}`);
  }
  const cards = generated
    .map((card) => insightCardSchema.parse(card))
    .filter((card) => validateInsightNumbers(card, [...allowedMetrics]));
  return { cards, start: range.start, end: range.end };
}

export async function refreshInsights(
  input: unknown,
): Promise<{ ok: boolean; message: string; cards: InsightView[] }> {
  const session = await requireUser();
  const parsed = refreshSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: 'Geçersiz analiz dönemi.', cards: [] };

  const dateKey = new Date(`${turkeyDateKey()}T12:00:00.000Z`);
  const { cards, start, end } = await calculateCards(session.user.id, parsed.data.period);
  const refreshed = await db.$transaction(async (tx) => {
    await tx.aiUsage.upsert({
      where: { userId_date: { userId: session.user.id, date: dateKey } },
      create: { userId: session.user.id, date: dateKey, requests: 0, tokens: 0 },
      update: {},
    });
    const quotaClaimed = await tx.aiUsage.updateMany({
      where: { userId: session.user.id, date: dateKey, requests: { lt: 500 } },
      data: { requests: { increment: 1 }, updatedAt: new Date() },
    });
    if (quotaClaimed.count !== 1) return false;

    await tx.aiInsight.deleteMany({
      where: {
        userId: session.user.id,
        kind: { in: ['KATEGORI', 'DEGISIM', 'ANOMALI', 'ABONELIK', 'VERI'] },
      },
    });
    await tx.aiInsight.createMany({
      data: cards.map((card) => ({
        userId: session.user.id,
        kind: card.kind,
        title: card.title,
        content: `${card.description} İlgili rakam: ${card.metric}. ${card.recommendation}`,
        description: card.description,
        metric: card.metric,
        recommendation: card.recommendation,
        source: card.source,
        periodStart: start,
        periodEnd: end,
      })),
    });
    return true;
  });
  if (!refreshed) {
    return {
      ok: false,
      message: 'Bugün için analiz yenileme kotası doldu.',
      cards: await getInsights(),
    };
  }
  revalidatePath('/');
  revalidatePath('/icgoruler');
  return { ok: true, message: 'İçgörüler yenilendi.', cards: await getInsights() };
}

export async function setInsightFeedback(
  insightId: unknown,
  helpful: unknown,
): Promise<{ ok: boolean; message: string }> {
  const session = await requireUser();
  const id = z.string().cuid().safeParse(insightId);
  const value = z.boolean().safeParse(helpful);
  if (!id.success || !value.success) return { ok: false, message: 'Geçersiz geri bildirim.' };
  const updated = await db.aiInsight.updateMany({
    where: { id: id.data, userId: session.user.id },
    data: { helpful: value.data },
  });
  revalidatePath('/icgoruler');
  revalidatePath('/');
  return updated.count === 1
    ? { ok: true, message: 'Geri bildiriminiz kaydedildi.' }
    : { ok: false, message: 'İçgörü bulunamadı.' };
}
