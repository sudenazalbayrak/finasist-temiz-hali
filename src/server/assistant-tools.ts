import { z } from 'zod';
import { db } from '@/server/db';
import { formatTryKurus } from '@/lib/format-currency';

export { formatTryKurus } from '@/lib/format-currency';

const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
});

export const donemSchema = z.object({
  start: dateSchema.optional(),
  end: dateSchema.optional(),
});

export const kategoriSchema = z.object({
  categoryName: z.string().trim().min(1).max(60),
  start: dateSchema.optional(),
  end: dateSchema.optional(),
});

export type AssistantToolResult = {
  tool: string;
  evidence: unknown;
};

function dateRange(input: z.infer<typeof donemSchema>) {
  const now = new Date();
  const start = input.start
    ? new Date(`${input.start}T00:00:00.000Z`)
    : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const end = input.end
    ? new Date(`${input.end}T00:00:00.000Z`)
    : new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  return { start, end };
}

export async function donemOzeti(userId: string, input: unknown): Promise<AssistantToolResult> {
  const parsed = donemSchema.parse(input);
  const { start, end } = dateRange(parsed);
  const [income, expense] = await Promise.all([
    db.transaction.aggregate({
      where: { userId, deletedAt: null, type: 'GELIR', date: { gte: start, lt: end } },
      _sum: { amount: true },
    }),
    db.transaction.aggregate({
      where: { userId, deletedAt: null, type: 'GIDER', date: { gte: start, lt: end } },
      _sum: { amount: true },
    }),
  ]);
  const gelir = income._sum.amount ? Number(income._sum.amount) : 0;
  const gider = expense._sum.amount ? Number(expense._sum.amount) : 0;
  return {
    tool: 'donemOzeti',
    evidence: {
      start: start.toISOString().slice(0, 10),
      end: end.toISOString().slice(0, 10),
      gelir: formatTryKurus(gelir),
      gider: formatTryKurus(gider),
      bakiye: formatTryKurus(gelir - gider),
    },
  };
}

export async function kategoriHarcama(userId: string, input: unknown): Promise<AssistantToolResult> {
  const parsed = kategoriSchema.parse(input);
  const { start, end } = dateRange(parsed);
  const transactions = await db.transaction.findMany({
    where: {
      userId,
      deletedAt: null,
      type: 'GIDER',
      date: { gte: start, lt: end },
      category: { name: { equals: parsed.categoryName, mode: 'insensitive' } },
    },
    select: { amount: true },
  });
  const toplam = transactions.reduce((sum, item) => sum + Number(item.amount), 0);
  return {
    tool: 'kategoriHarcama',
    evidence: {
      kategori: parsed.categoryName,
      islemSayisi: transactions.length,
      toplam: formatTryKurus(toplam),
    },
  };
}

export async function yaklasanOdemeler(userId: string, input: unknown): Promise<AssistantToolResult> {
  const parsed = donemSchema.parse(input);
  const now = parsed.start ? new Date(`${parsed.start}T00:00:00.000Z`) : new Date();
  const end = parsed.end ? new Date(`${parsed.end}T00:00:00.000Z`) : new Date(now.getTime() + 30 * 86_400_000);
  const [reminders, installments] = await Promise.all([
    db.paymentReminder.findMany({
      where: { userId, paidAt: null, dueDate: { gte: now, lt: end } },
      select: { title: true, amount: true, dueDate: true },
      orderBy: { dueDate: 'asc' },
      take: 10,
    }),
    db.installment.findMany({
      where: { userId, paidAt: null, dueDate: { gte: now, lt: end } },
      select: { amount: true, dueDate: true, debt: { select: { name: true } } },
      orderBy: { dueDate: 'asc' },
      take: 10,
    }),
  ]);
  const odemeler = [
    ...reminders.map((item) => ({ ad: item.title, tutar: formatTryKurus(Number(item.amount ?? 0)), tarih: item.dueDate.toISOString().slice(0, 10) })),
    ...installments.map((item) => ({ ad: item.debt.name, tutar: formatTryKurus(Number(item.amount)), tarih: item.dueDate.toISOString().slice(0, 10) })),
  ].sort((a, b) => a.tarih.localeCompare(b.tarih)).slice(0, 10);
  return { tool: 'yaklasanOdemeler', evidence: { odemeler } };
}

export async function borcDurumu(userId: string, input: unknown): Promise<AssistantToolResult> {
  void input;
  const debts = await db.debt.findMany({
    where: { userId, status: 'ACIK' },
    select: { name: true, outstanding: true, monthlyAmount: true, dueDate: true },
  });
  return {
    tool: 'borcDurumu',
    evidence: {
      borclar: debts.map((item) => ({
        ad: item.name,
        kalan: formatTryKurus(Number(item.outstanding)),
        aylikTaksit: formatTryKurus(Number(item.monthlyAmount)),
        sonOdeme: item.dueDate?.toISOString().slice(0, 10) ?? null,
      })),
      toplamKalan: formatTryKurus(debts.reduce((sum, item) => sum + Number(item.outstanding), 0)),
      aylikTaksitToplami: formatTryKurus(debts.reduce((sum, item) => sum + Number(item.monthlyAmount), 0)),
    },
  };
}

export async function butceDurumu(userId: string, input: unknown): Promise<AssistantToolResult> {
  const parsed = donemSchema.parse(input);
  const now = parsed.start ? new Date(`${parsed.start}T00:00:00.000Z`) : new Date();
  const budgets = await db.budget.findMany({
    where: {
      userId,
      periodStart: { lte: now },
      periodEnd: { gte: now },
    },
    select: {
      name: true,
      limit: true,
      periodStart: true,
      periodEnd: true,
      categoryId: true,
      category: { select: { name: true } },
    },
  });
  const results = await Promise.all(budgets.map(async (budget) => {
    const spent = await db.transaction.aggregate({
      where: {
        userId,
        deletedAt: null,
        type: 'GIDER',
        categoryId: budget.categoryId ?? undefined,
        date: { gte: budget.periodStart, lte: budget.periodEnd },
      },
      _sum: { amount: true },
    });
    const harcanan = Number(spent._sum.amount ?? 0);
    return {
      ad: budget.name,
      kategori: budget.category?.name ?? null,
      limit: formatTryKurus(Number(budget.limit)),
      harcanan: formatTryKurus(harcanan),
      kalan: formatTryKurus(Number(budget.limit) - harcanan),
    };
  }));
  return { tool: 'butceDurumu', evidence: { butceler: results } };
}

export async function tahmin(userId: string, input: unknown): Promise<AssistantToolResult> {
  void input;
  const now = new Date();
  const months = Array.from({ length: 3 }, (_, index) => {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - index, 1));
    return date;
  }).reverse();
  const monthly = await Promise.all(months.map(async (start) => {
    const end = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1));
    const [income, expense] = await Promise.all([
      db.transaction.aggregate({ where: { userId, deletedAt: null, type: 'GELIR', date: { gte: start, lt: end } }, _sum: { amount: true } }),
      db.transaction.aggregate({ where: { userId, deletedAt: null, type: 'GIDER', date: { gte: start, lt: end } }, _sum: { amount: true } }),
    ]);
    return {
      ay: start.toISOString().slice(0, 7),
      gelir: Number(income._sum.amount ?? 0),
      gider: Number(expense._sum.amount ?? 0),
    };
  }));
  const withData = monthly.filter((item) => item.gelir > 0 || item.gider > 0);
  if (withData.length === 0) {
    return { tool: 'tahmin', evidence: { yeterliVeri: false, mesaj: 'Henüz tahmin için kayıt yok.' } };
  }
  const gelirOrt = Math.round(withData.reduce((sum, item) => sum + item.gelir, 0) / withData.length);
  const giderOrt = Math.round(withData.reduce((sum, item) => sum + item.gider, 0) / withData.length);
  return {
    tool: 'tahmin',
    evidence: {
      yeterliVeri: true,
      tahminiGelir: formatTryKurus(gelirOrt),
      tahminiGider: formatTryKurus(giderOrt),
      tahminiAySonu: formatTryKurus(gelirOrt - giderOrt),
    },
  };
}
