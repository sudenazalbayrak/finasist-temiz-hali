'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { z } from 'zod';
import {
  categorySchema,
  recurringRuleSchema,
  transactionFilterSchema,
  transactionSchema,
} from '@/lib/transaction-validation';
import { requireUser } from '@/server/auth';
import { db } from '@/server/db';
import { donemAraligi, istanbulTarihAnahtari } from '@/lib/donem';
import { recurringTransactionKey } from '@/server/recurring-generator';

export type ActionResult = {
  ok: boolean;
  message: string;
  fieldErrors?: Record<string, string[]>;
  transactionId?: string;
};

const expenseCategories = [
  ['Market', '#16A34A', 'shopping-cart'],
  ['Fatura', '#2563EB', 'receipt'],
  ['Kira', '#7C3AED', 'home'],
  ['Ulaşım', '#EA580C', 'bus'],
  ['Sağlık', '#DC2626', 'heart-pulse'],
  ['Eğlence', '#DB2777', 'ticket'],
  ['Eğitim', '#0891B2', 'graduation-cap'],
  ['Giyim', '#C026D3', 'shirt'],
  ['Diğer', '#64748B', 'circle'],
] as const;

const incomeCategories = [
  ['Maaş', '#15803D', 'wallet'],
  ['Ek gelir', '#0F766E', 'banknote'],
  ['Diğer', '#64748B', 'circle'],
] as const;

export async function ensureDefaultCategories() {
  const session = await requireUser();

  await db.category.createMany({
    data: [
      ...expenseCategories.map(([name, color, icon]) => ({
        userId: session.user.id,
        name,
        type: 'GIDER' as const,
        color,
        icon,
        isDefault: true,
      })),
      ...incomeCategories.map(([name, color, icon]) => ({
        userId: session.user.id,
        name,
        type: 'GELIR' as const,
        color,
        icon,
        isDefault: true,
      })),
    ],
    skipDuplicates: true,
  });
}

function invalidateSummary(userId: string) {
  revalidateTag(`summary:${userId}`, 'max');
  revalidatePath('/');
}

export async function saveTransaction(input: unknown): Promise<ActionResult> {
  const session = await requireUser();
  const parsed = transactionSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: 'Bilgileri kontrol edip tekrar deneyin.',
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const category = await db.category.findFirst({
    where: {
      id: parsed.data.categoryId,
      userId: session.user.id,
      type: parsed.data.type,
      isHidden: false,
    },
    select: { id: true, name: true },
  });
  if (!category) {
    return {
      ok: false,
      message: 'Seçilen kategori bulunamadı veya bu işlem türüne uygun değil.',
      fieldErrors: { categoryId: ['Geçerli bir kategori seçin.'] },
    };
  }

  const date = new Date(`${parsed.data.date}T12:00:00.000Z`);
  const data = {
    amount: BigInt(parsed.data.amount),
    type: parsed.data.type,
    categoryId: category.id,
    date,
    description: parsed.data.description || null,
    note: parsed.data.note || null,
  };

  if (parsed.data.id) {
    const updated = await db.transaction.updateMany({
      where: { id: parsed.data.id, userId: session.user.id, deletedAt: null },
      data,
    });
    if (updated.count !== 1)
      return { ok: false, message: 'İşlem bulunamadı veya başka kullanıcıya ait.' };
  } else {
    const created = await db.transaction.upsert({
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
      select: { id: true },
    });
    invalidateSummary(session.user.id);
    revalidatePath('/islemler');
    const formatted = new Intl.NumberFormat('tr-TR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(parsed.data.amount / 100);
    return {
      ok: true,
      message: `${parsed.data.type === 'GIDER' ? 'Gider' : 'Gelir'} kaydedildi: ${formatted} ₺ ${category.name}`,
      transactionId: created.id,
    };
  }

  invalidateSummary(session.user.id);
  revalidatePath('/islemler');
  const formatted = new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(parsed.data.amount / 100);
  return {
    ok: true,
    message: `${parsed.data.type === 'GIDER' ? 'Gider' : 'Gelir'} kaydedildi: ${formatted} ₺ ${category.name}`,
  };
}

export async function deleteTransaction(transactionId: unknown): Promise<ActionResult> {
  const session = await requireUser();
  const parsed = z.string().cuid().safeParse(transactionId);
  if (!parsed.success) return { ok: false, message: 'Geçersiz işlem kimliği.' };

  const deleted = await db.transaction.updateMany({
    where: { id: parsed.data, userId: session.user.id, deletedAt: null },
    data: { deletedAt: new Date() },
  });
  if (deleted.count !== 1)
    return { ok: false, message: 'İşlem bulunamadı veya başka kullanıcıya ait.' };

  invalidateSummary(session.user.id);
  revalidatePath('/islemler');
  return { ok: true, message: 'İşlem silindi.' };
}

export async function restoreTransaction(transactionId: unknown): Promise<ActionResult> {
  const session = await requireUser();
  const parsed = z.string().cuid().safeParse(transactionId);
  if (!parsed.success) return { ok: false, message: 'Geçersiz işlem kimliği.' };

  const restored = await db.transaction.updateMany({
    where: { id: parsed.data, userId: session.user.id, deletedAt: { not: null } },
    data: { deletedAt: null },
  });
  if (restored.count !== 1) return { ok: false, message: 'İşlem geri alınamadı.' };

  invalidateSummary(session.user.id);
  revalidatePath('/islemler');
  return { ok: true, message: 'İşlem geri alındı.' };
}

export async function saveCategory(input: unknown): Promise<ActionResult> {
  const session = await requireUser();
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: 'Kategori bilgilerini kontrol edin.',
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  if (parsed.data.id) {
    const existing = await db.category.findFirst({
      where: { id: parsed.data.id, userId: session.user.id },
      select: { id: true },
    });
    if (!existing) return { ok: false, message: 'Kategori bulunamadı veya başka kullanıcıya ait.' };
    await db.category.update({
      where: { id: existing.id },
      data: { name: parsed.data.name, color: parsed.data.color, icon: parsed.data.icon },
    });
    invalidateSummary(session.user.id);
    revalidatePath('/islemler');
    return { ok: true, message: 'Kategori güncellendi.', transactionId: existing.id };
  } else {
    const duplicate = await db.category.findFirst({
      where: {
        userId: session.user.id,
        name: parsed.data.name,
        type: parsed.data.type,
        isHidden: false,
      },
      select: { id: true },
    });
    if (duplicate)
      return {
        ok: false,
        message: 'Bu türde aynı adlı kategori zaten var.',
        fieldErrors: { name: ['Farklı bir kategori adı kullanın.'] },
      };

    const created = await db.category.create({
      data: {
        userId: session.user.id,
        name: parsed.data.name,
        type: parsed.data.type,
        color: parsed.data.color,
        icon: parsed.data.icon,
      },
      select: { id: true },
    });
    invalidateSummary(session.user.id);
    revalidatePath('/islemler');
    return { ok: true, message: 'Kategori eklendi.', transactionId: created.id };
  }

  revalidatePath('/islemler');
}

export async function hideCategory(categoryId: unknown, reassign: boolean): Promise<ActionResult> {
  const session = await requireUser();
  const parsed = z.string().cuid().safeParse(categoryId);
  if (!parsed.success) return { ok: false, message: 'Geçersiz kategori kimliği.' };

  const category = await db.category.findFirst({
    where: { id: parsed.data, userId: session.user.id },
  });
  if (!category) return { ok: false, message: 'Kategori bulunamadı veya başka kullanıcıya ait.' };
  if (category.isDefault)
    return { ok: false, message: 'Varsayılan kategoriler korunur; gizlenemez veya silinemez.' };

  if (reassign) {
    const other = await db.category.findFirst({
      where: { userId: session.user.id, type: category.type, name: 'Diğer', isHidden: false },
    });
    if (!other)
      return { ok: false, message: '"Diğer" kategorisi bulunamadı. Önce bir tane oluşturun.' };
    await db.$transaction([
      db.transaction.updateMany({
        where: { userId: session.user.id, categoryId: category.id, deletedAt: null },
        data: { categoryId: other.id },
      }),
      db.category.update({
        where: { id: category.id },
        data: { isHidden: true },
      }),
    ]);
  } else {
    await db.category.update({ where: { id: category.id }, data: { isHidden: true } });
  }

  invalidateSummary(session.user.id);
  revalidatePath('/islemler');
  return { ok: true, message: 'Kategori gizlendi.' };
}

export type TransactionListResult = {
  ok: boolean;
  message?: string;
  transactions: Array<{
    id: string;
    amount: number;
    type: 'GELIR' | 'GIDER';
    date: string;
    description: string | null;
    note: string | null;
    categoryId: string | null;
    category: { id: string; name: string; color: string; icon: string } | null;
  }>;
  summary: { income: number; expense: number; difference: number };
  nextCursor: string | null;
};

export async function listTransactions(input: unknown): Promise<TransactionListResult> {
  const session = await requireUser();
  const parsed = transactionFilterSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: 'Filtreleri kontrol edin.',
      transactions: [],
      summary: { income: 0, expense: 0, difference: 0 },
      nextCursor: null,
    };
  }

  let from: Date | undefined;
  let to: Date | undefined;
  if (parsed.data.period === 'today') {
    ({ start: from, end: to } = donemAraligi('gun'));
  } else if (parsed.data.period === 'week') {
    ({ start: from, end: to } = donemAraligi('hafta'));
  } else if (parsed.data.period === 'month') {
    ({ start: from, end: to } = donemAraligi('ay'));
  } else if (parsed.data.period === 'year') {
    ({ start: from, end: to } = donemAraligi('yil'));
  } else if (parsed.data.period === 'custom') {
    if (parsed.data.from) from = new Date(`${parsed.data.from}T00:00:00.000Z`);
    if (parsed.data.to) to = new Date(`${parsed.data.to}T00:00:00.000Z`);
  }
  if (parsed.data.period !== 'custom' && !parsed.data.from && parsed.data.to) {
    // Period presets own their date bounds.
  }

  const where = {
    userId: session.user.id,
    deletedAt: null,
    ...(parsed.data.type !== 'all' ? { type: parsed.data.type } : {}),
    ...(parsed.data.categoryId ? { categoryId: parsed.data.categoryId } : {}),
    ...(parsed.data.search
      ? { description: { contains: parsed.data.search, mode: 'insensitive' as const } }
      : {}),
    ...(from || to
      ? {
          date: {
            ...(from ? { gte: from } : {}),
            ...(to
              ? { lt: parsed.data.period === 'custom' ? new Date(to.getTime() + 86_400_000) : to }
              : {}),
          },
        }
      : {}),
    ...(parsed.data.minAmount !== undefined || parsed.data.maxAmount !== undefined
      ? {
          amount: {
            ...(parsed.data.minAmount !== undefined ? { gte: BigInt(parsed.data.minAmount) } : {}),
            ...(parsed.data.maxAmount !== undefined ? { lte: BigInt(parsed.data.maxAmount) } : {}),
          },
        }
      : {}),
  };

  const [transactions, income, expense] = await Promise.all([
    db.transaction.findMany({
      where,
      orderBy: [{ date: 'desc' }, { createdAt: 'desc' }],
      take: 51,
      ...(parsed.data.cursor ? { cursor: { id: parsed.data.cursor }, skip: 1 } : {}),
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
    db.transaction.aggregate({ where: { ...where, type: 'GELIR' }, _sum: { amount: true } }),
    db.transaction.aggregate({ where: { ...where, type: 'GIDER' }, _sum: { amount: true } }),
  ]);

  const hasMore = transactions.length > 50;
  const page = hasMore ? transactions.slice(0, 50) : transactions;
  return {
    ok: true,
    transactions: page.map((transaction) => ({
      id: transaction.id,
      amount: Number(transaction.amount),
      type: transaction.type,
      date: transaction.date.toISOString().slice(0, 10),
      description: transaction.description,
      note: transaction.note,
      categoryId: transaction.categoryId,
      category: transaction.category,
    })),
    summary: {
      income: income._sum.amount ? Number(income._sum.amount) : 0,
      expense: expense._sum.amount ? Number(expense._sum.amount) : 0,
      difference:
        (income._sum.amount ? Number(income._sum.amount) : 0) -
        (expense._sum.amount ? Number(expense._sum.amount) : 0),
    },
    nextCursor: hasMore ? (page.at(-1)?.id ?? null) : null,
  };
}

export async function saveRecurringRule(input: unknown): Promise<ActionResult> {
  const session = await requireUser();
  const parsed = recurringRuleSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: 'Tekrarlayan işlem bilgilerini kontrol edin.',
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    };
  }

  const category = await db.category.findFirst({
    where: {
      id: parsed.data.categoryId,
      userId: session.user.id,
      type: parsed.data.type,
      isHidden: false,
    },
    select: { id: true },
  });
  if (!category)
    return {
      ok: false,
      message: 'Geçerli bir kategori seçin.',
      fieldErrors: { categoryId: ['Kategori bulunamadı.'] },
    };

  const startDate = new Date(`${parsed.data.startDate}T12:00:00.000Z`);
  const endDate = parsed.data.endDate ? new Date(`${parsed.data.endDate}T12:00:00.000Z`) : null;
  const data = {
    name: parsed.data.name,
    amount: BigInt(parsed.data.amount),
    type: parsed.data.type,
    categoryId: category.id,
    frequency: parsed.data.frequency,
    startDate,
    nextDate: startDate,
    endDate,
  };

  if (parsed.data.id) {
    const updated = await db.recurringRule.updateMany({
      where: { id: parsed.data.id, userId: session.user.id },
      data,
    });
    if (updated.count !== 1) return { ok: false, message: 'Tekrarlayan işlem bulunamadı.' };
  } else {
    await db.$transaction(async (tx) => {
      const rule = await tx.recurringRule.upsert({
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
        select: { id: true, frequency: true },
      });

      if (parsed.data.startDate <= istanbulTarihAnahtari()) {
        const idempotencyKey = recurringTransactionKey(rule.id, startDate, rule.frequency);
        await tx.transaction.upsert({
          where: { userId_idempotencyKey: { userId: session.user.id, idempotencyKey } },
          create: {
            userId: session.user.id,
            recurringId: rule.id,
            amount: BigInt(parsed.data.amount),
            type: parsed.data.type,
            categoryId: category.id,
            date: startDate,
            description: parsed.data.name,
            note: `Tekrarlayan işlem (${rule.frequency})`,
            idempotencyKey,
          },
          update: {},
        });
      }
    });
  }
  invalidateSummary(session.user.id);
  revalidatePath('/islemler');
  revalidatePath('/odemeler');
  return { ok: true, message: 'Tekrarlayan işlem kuralı kaydedildi.' };
}

export async function setRecurringRuleActive(
  ruleId: unknown,
  active: unknown,
): Promise<ActionResult> {
  const session = await requireUser();
  const id = z.string().cuid().safeParse(ruleId);
  const enabled = z.boolean().safeParse(active);
  if (!id.success || !enabled.success) return { ok: false, message: 'Geçersiz tekrarlayan işlem.' };

  const updated = await db.recurringRule.updateMany({
    where: { id: id.data, userId: session.user.id },
    data: { active: enabled.data },
  });
  if (updated.count !== 1) return { ok: false, message: 'Tekrarlayan işlem bulunamadı.' };
  invalidateSummary(session.user.id);
  revalidatePath('/islemler');
  revalidatePath('/odemeler');
  return {
    ok: true,
    message: enabled.data
      ? 'Tekrarlayan işlem devam ettirildi.'
      : 'Tekrarlayan işlem duraklatıldı.',
  };
}

export async function deleteRecurringRule(ruleId: unknown): Promise<ActionResult> {
  const session = await requireUser();
  const parsed = z.string().cuid().safeParse(ruleId);
  if (!parsed.success) return { ok: false, message: 'Geçersiz tekrarlayan işlem.' };

  const rule = await db.recurringRule.findFirst({
    where: { id: parsed.data, userId: session.user.id },
    select: { id: true, name: true },
  });
  if (!rule) return { ok: false, message: 'Tekrarlayan işlem bulunamadı.' };

  await db.$transaction([
    db.transaction.deleteMany({
      where: { recurringId: rule.id, userId: session.user.id },
    }),
    db.recurringRule.deleteMany({
      where: { id: rule.id, userId: session.user.id },
    }),
  ]);

  invalidateSummary(session.user.id);
  revalidatePath('/islemler');
  revalidatePath('/odemeler');
  return { ok: true, message: 'Tekrarlayan işlem ve bağlı tüm kayıtlar silindi.' };
}
