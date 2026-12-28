'use server';

import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { requireUser } from '@/server/auth';
import { db } from '@/server/db';
import {
  getBudgetThreshold,
  getBudgetUsagePercent,
  getGoalProgressPercent,
  getMonthlySavingsAmount,
  getMonthProjection,
  getCurrentMonthRange,
} from '@/lib/budget-calculations';

export type BudgetActionResult = {
  ok: boolean;
  message: string;
  fieldErrors?: Record<string, string[]>;
};

const moneySchema = z.number().int().min(1).max(1_000_000_000_00);
const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .nullable();

function isSerializationConflict(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2034';
}

export async function saveBudget(input: unknown): Promise<BudgetActionResult> {
  const session = await requireUser();
  const parsed = z
    .object({
      id: z.string().cuid().optional(),
      idempotencyKey: z.string().uuid().optional(),
      name: z.string().trim().min(1).max(50),
      categoryId: z.string().cuid().nullable(),
      limit: moneySchema,
    })
    .refine((value) => Boolean(value.id) || Boolean(value.idempotencyKey), {
      message: 'İşlem anahtarı gerekli.',
      path: ['idempotencyKey'],
    })
    .safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: 'Bütçe bilgilerini kontrol edip tekrar deneyin.',
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  if (parsed.data.categoryId) {
    const category = await db.category.findFirst({
      where: {
        id: parsed.data.categoryId,
        userId: session.user.id,
        type: 'GIDER',
        isHidden: false,
      },
      select: { id: true },
    });
    if (!category)
      return {
        ok: false,
        message: 'Geçerli bir gider kategorisi seçin.',
        fieldErrors: { categoryId: ['Kategori bulunamadı.'] },
      };
  }

  const { start, end } = getCurrentMonthRange();
  const data = {
    name: parsed.data.name,
    categoryId: parsed.data.categoryId,
    limit: BigInt(parsed.data.limit),
    periodStart: start,
    periodEnd: end,
  };

  if (parsed.data.id) {
    const existing = await db.budget.findFirst({
      where: { id: parsed.data.id, userId: session.user.id },
      select: { id: true },
    });
    if (!existing) return { ok: false, message: 'Bütçe bulunamadı veya başka kullanıcıya ait.' };
    await db.budget.update({ where: { id: existing.id }, data });
  } else {
    const where = {
      userId: session.user.id,
      categoryId: parsed.data.categoryId,
      periodStart: start,
      periodEnd: end,
    };
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        await db.$transaction(
          async (tx) => {
            const existing = await tx.budget.findFirst({ where, select: { id: true } });
            if (existing) {
              await tx.budget.update({ where: { id: existing.id }, data });
            } else {
              await tx.budget.upsert({
                where: {
                  userId_idempotencyKey: {
                    userId: session.user.id,
                    idempotencyKey: parsed.data.idempotencyKey!,
                  },
                },
                update: {},
                create: {
                  ...data,
                  userId: session.user.id,
                  idempotencyKey: parsed.data.idempotencyKey,
                },
              });
            }
          },
          { isolationLevel: 'Serializable' },
        );
        break;
      } catch (error) {
        if (!isSerializationConflict(error) || attempt === 2) throw error;
      }
    }
  }

  revalidatePath('/butce');
  revalidatePath('/');
  revalidatePath('/bildirimler');
  return { ok: true, message: 'Bütçe kaydedildi.' };
}

export async function deleteBudget(budgetId: unknown): Promise<BudgetActionResult> {
  const session = await requireUser();
  const parsed = z.string().cuid().safeParse(budgetId);
  if (!parsed.success) return { ok: false, message: 'Geçersiz bütçe.' };
  const deleted = await db.budget.deleteMany({
    where: { id: parsed.data, userId: session.user.id },
  });
  if (deleted.count !== 1) return { ok: false, message: 'Bütçe bulunamadı.' };
  revalidatePath('/butce');
  revalidatePath('/');
  return { ok: true, message: 'Bütçe silindi.' };
}

export async function saveSavingsGoal(input: unknown): Promise<BudgetActionResult> {
  const session = await requireUser();
  const parsed = z
    .object({
      id: z.string().cuid().optional(),
      idempotencyKey: z.string().uuid().optional(),
      name: z.string().trim().min(1).max(50),
      targetAmount: moneySchema,
      savedAmount: z.number().int().min(0).max(1_000_000_000_00),
      targetDate: dateSchema,
    })
    .refine((value) => Boolean(value.id) || Boolean(value.idempotencyKey), {
      message: 'İşlem anahtarı gerekli.',
      path: ['idempotencyKey'],
    })
    .safeParse(input);
  if (!parsed.success)
    return {
      ok: false,
      message: 'Hedef bilgilerini kontrol edin.',
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };

  const savedAmount = Math.min(parsed.data.savedAmount, parsed.data.targetAmount);
  const targetDate = parsed.data.targetDate
    ? new Date(`${parsed.data.targetDate}T12:00:00.000Z`)
    : null;
  const data = {
    name: parsed.data.name,
    targetAmount: BigInt(parsed.data.targetAmount),
    savedAmount: BigInt(savedAmount),
    targetDate,
  };

  if (parsed.data.id) {
    const existing = await db.savingsGoal.findFirst({
      where: { id: parsed.data.id, userId: session.user.id },
      select: { id: true },
    });
    if (!existing) return { ok: false, message: 'Hedef bulunamadı veya başka kullanıcıya ait.' };
    await db.savingsGoal.update({ where: { id: existing.id }, data });
  } else {
    await db.savingsGoal.upsert({
      where: {
        userId_idempotencyKey: {
          userId: session.user.id,
          idempotencyKey: parsed.data.idempotencyKey!,
        },
      },
      update: {},
      create: { ...data, userId: session.user.id, idempotencyKey: parsed.data.idempotencyKey },
    });
  }

  revalidatePath('/butce');
  revalidatePath('/');
  return { ok: true, message: 'Tasarruf hedefi kaydedildi.' };
}

export async function adjustSavingsGoal(
  goalId: unknown,
  amount: unknown,
): Promise<BudgetActionResult> {
  const session = await requireUser();
  const idParsed = z.string().cuid().safeParse(goalId);
  const amountParsed = z
    .number()
    .int()
    .min(-1_000_000_000_00)
    .max(1_000_000_000_00)
    .safeParse(amount);
  if (!idParsed.success || !amountParsed.success || amountParsed.data === 0) {
    return { ok: false, message: 'Geçerli bir tasarruf tutarı girin.' };
  }

  const goal = await db.savingsGoal.findFirst({
    where: { id: idParsed.data, userId: session.user.id },
    select: { id: true, savedAmount: true, targetAmount: true },
  });
  if (!goal) return { ok: false, message: 'Hedef bulunamadı.' };

  const current = Number(goal.savedAmount);
  const target = Number(goal.targetAmount);
  const next =
    amountParsed.data > 0
      ? Math.min(target, current + amountParsed.data)
      : Math.max(0, current + amountParsed.data);
  await db.savingsGoal.update({ where: { id: goal.id }, data: { savedAmount: BigInt(next) } });

  revalidatePath('/butce');
  revalidatePath('/');
  if (next === target) {
    const existing = await db.paymentReminder.findFirst({
      where: { userId: session.user.id, sourceKey: `savings-complete:${goal.id}` },
      select: { id: true },
    });
    if (!existing) {
      await db.paymentReminder.create({
        data: {
          userId: session.user.id,
          title: 'Tasarruf hedefiniz tamamlandı',
          dueDate: new Date(),
          notifyAt: new Date(),
          sourceKey: `savings-complete:${goal.id}`,
          channel: 'IN_APP',
        },
      });
    }
  }
  return {
    ok: true,
    message: next === target ? 'Hedef tamamlandı. Tebrikler!' : 'Tasarruf hedefi güncellendi.',
  };
}

export async function deleteSavingsGoal(goalId: unknown): Promise<BudgetActionResult> {
  const session = await requireUser();
  const parsed = z.string().cuid().safeParse(goalId);
  if (!parsed.success) return { ok: false, message: 'Geçersiz tasarruf hedefi.' };
  const deleted = await db.savingsGoal.deleteMany({
    where: { id: parsed.data, userId: session.user.id },
  });
  if (deleted.count !== 1) return { ok: false, message: 'Hedef bulunamadı.' };
  revalidatePath('/butce');
  revalidatePath('/');
  return { ok: true, message: 'Tasarruf hedefi silindi.' };
}

export async function createBudgetThresholdNotifications(
  items: Array<{ budgetId: string; spent: number; limit: number }>,
) {
  const session = await requireUser();
  const now = new Date();
  const monthKey = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;

  for (const item of items) {
    const percent = getBudgetUsagePercent(item.spent, item.limit);
    const threshold = getBudgetThreshold(percent);
    if (!threshold) continue;
    const thresholds =
      percent >= 100
        ? [
            { key: '80', title: 'Bütçe limitinizin %80’ine yaklaştınız' },
            { key: '100', title: 'Bütçe limitiniz doldu' },
          ]
        : [{ key: '80', title: 'Bütçe limitinizin %80’ine yaklaştınız' }];

    for (const notification of thresholds) {
      const sourceKey = `budget:${item.budgetId}:${monthKey}:${notification.key}`;
      const existing = await db.paymentReminder.findUnique({
        where: { userId_sourceKey: { userId: session.user.id, sourceKey } },
        select: { id: true },
      });
      if (existing) continue;
      await db.paymentReminder.create({
        data: {
          userId: session.user.id,
          title: notification.title,
          dueDate: now,
          notifyAt: now,
          sourceKey,
          channel: 'IN_APP',
        },
      });
    }
  }
}

export type BudgetOverview = {
  budgets: Array<{
    id: string;
    name: string;
    categoryId: string | null;
    categoryName: string | null;
    limit: number;
    spent: number;
    remaining: number;
    percent: number;
  }>;
  goals: Array<{
    id: string;
    name: string;
    targetAmount: number;
    savedAmount: number;
    targetDate: string | null;
    progress: number;
    monthlyAmount: number;
  }>;
  projection: number;
  recommendations: Array<{ categoryId: string; categoryName: string; amount: number }>;
};

export async function getBudgetOverview(): Promise<BudgetOverview> {
  const session = await requireUser();
  const now = new Date();
  const { start, end } = getCurrentMonthRange(now);

  await db.category.findMany({
    where: { userId: session.user.id, type: 'GIDER', isHidden: false },
    select: { id: true },
  });

  const allLatestBudgets = await db.budget.findMany({
    where: { userId: session.user.id },
    orderBy: [{ periodStart: 'desc' }, { createdAt: 'desc' }],
  });
  const latestByCategory = new Map<string, (typeof allLatestBudgets)[number]>();
  for (const budget of allLatestBudgets) {
    const key = budget.categoryId ?? 'TOTAL';
    if (!latestByCategory.has(key)) latestByCategory.set(key, budget);
  }

  for (const [key, budget] of latestByCategory) {
    const existing = await db.budget.findFirst({
      where: {
        userId: session.user.id,
        categoryId: key === 'TOTAL' ? null : key,
        periodStart: start,
        periodEnd: end,
      },
      select: { id: true },
    });
    if (!existing) {
      await db.budget.create({
        data: {
          userId: session.user.id,
          categoryId: key === 'TOTAL' ? null : key,
          name: budget.name,
          limit: budget.limit,
          periodStart: start,
          periodEnd: end,
        },
      });
    }
  }

  const [budgets, grouped, goals, categories, history] = await Promise.all([
    db.budget.findMany({
      where: { userId: session.user.id, periodStart: start, periodEnd: end },
      include: { category: { select: { id: true, name: true } } },
      orderBy: [{ categoryId: 'asc' }, { createdAt: 'asc' }],
    }),
    db.transaction.groupBy({
      by: ['categoryId'],
      where: {
        userId: session.user.id,
        deletedAt: null,
        type: 'GIDER',
        date: { gte: start, lt: end },
      },
      _sum: { amount: true },
    }),
    db.savingsGoal.findMany({
      where: { userId: session.user.id },
      orderBy: [{ targetDate: 'asc' }, { createdAt: 'desc' }],
    }),
    db.category.findMany({
      where: { userId: session.user.id, type: 'GIDER', isHidden: false },
      select: { id: true, name: true },
    }),
    db.transaction.groupBy({
      by: ['categoryId'],
      where: {
        userId: session.user.id,
        deletedAt: null,
        type: 'GIDER',
        date: {
          gte: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 3, 1)),
          lt: start,
        },
      },
      _sum: { amount: true },
    }),
  ]);

  const categoryById = new Map(categories.map((category) => [category.id, category.name]));
  const spentByCategory = new Map(
    grouped.map((item) => [
      item.categoryId ?? 'UNCATEGORIZED',
      item._sum.amount ? Number(item._sum.amount) : 0,
    ]),
  );
  const totalSpent = [...spentByCategory.values()].reduce((sum, value) => sum + value, 0);

  const budgetItems = budgets.map((budget) => {
    const spent = budget.categoryId ? (spentByCategory.get(budget.categoryId) ?? 0) : totalSpent;
    const limit = Number(budget.limit);
    return {
      id: budget.id,
      name: budget.name,
      categoryId: budget.categoryId,
      categoryName: budget.category?.name ?? null,
      limit,
      spent,
      remaining: limit - spent,
      percent: getBudgetUsagePercent(spent, limit),
    };
  });

  await createBudgetThresholdNotifications(
    budgetItems.map((budget) => ({
      budgetId: budget.id,
      spent: budget.spent,
      limit: budget.limit,
    })),
  );

  const recommendations = history
    .filter((item) => item.categoryId)
    .map((item) => {
      const categoryId = item.categoryId as string;
      const amount = item._sum.amount ? Math.ceil(Number(item._sum.amount) / 3) : 0;
      return {
        categoryId,
        categoryName: categoryById.get(categoryId) ?? 'Kategori',
        amount,
      };
    })
    .filter((item) => item.amount > 0);

  return {
    budgets: budgetItems,
    goals: goals.map((goal) => {
      const targetAmount = Number(goal.targetAmount);
      const savedAmount = Number(goal.savedAmount);
      return {
        id: goal.id,
        name: goal.name,
        targetAmount,
        savedAmount,
        targetDate: goal.targetDate?.toISOString().slice(0, 10) ?? null,
        progress: getGoalProgressPercent(savedAmount, targetAmount),
        monthlyAmount: getMonthlySavingsAmount(
          targetAmount,
          savedAmount,
          goal.targetDate?.toISOString().slice(0, 10) ?? null,
          now,
        ),
      };
    }),
    projection: getMonthProjection(totalSpent, now),
    recommendations,
  };
}
