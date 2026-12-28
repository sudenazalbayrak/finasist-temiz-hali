'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { z } from 'zod';
import { requireUser } from '@/server/auth';
import { db } from '@/server/db';
import { nextRecurringDate, recurringTransactionKey } from '@/server/recurring-generator';

export type PaymentActionResult = { ok: boolean; message: string };

async function ensureExpenseCategory(userId: string) {
  const existing = await db.category.findFirst({
    where: { userId, name: 'Borç/Taksit', type: 'GIDER', isHidden: false },
    select: { id: true },
  });
  if (existing) return existing.id;
  const created = await db.category.create({
    data: {
      userId,
      name: 'Borç/Taksit',
      type: 'GIDER',
      color: '#B45309',
      icon: 'landmark',
      isDefault: true,
    },
    select: { id: true },
  });
  return created.id;
}

async function ensureRecurringCategory(userId: string, categoryId: string | null) {
  if (categoryId) {
    const category = await db.category.findFirst({
      where: { id: categoryId, userId, type: 'GIDER', isHidden: false },
      select: { id: true },
    });
    if (category) return category.id;
  }
  return ensureExpenseCategory(userId);
}

export async function markPaymentPaid(
  kind: unknown,
  paymentId: unknown,
  dueDate: unknown,
): Promise<PaymentActionResult> {
  const session = await requireUser();
  const kindParsed = z.enum(['TAKSIT', 'TEKRARLAYAN']).safeParse(kind);
  const idParsed = z.string().cuid().safeParse(paymentId);
  const dateParsed = z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .safeParse(dueDate);
  if (!kindParsed.success || !idParsed.success || !dateParsed.success) {
    return { ok: false, message: 'Geçersiz ödeme bilgisi.' };
  }

  if (kindParsed.data === 'TAKSIT') {
    const installment = await db.installment.findFirst({
      where: { id: idParsed.data, userId: session.user.id },
      include: { debt: { select: { id: true, name: true } } },
    });
    if (!installment)
      return { ok: false, message: 'Taksit bulunamadı veya başka kullanıcıya ait.' };
    const categoryId = await ensureExpenseCategory(session.user.id);

    await db.$transaction(async (tx) => {
      await tx.installment.update({
        where: { id: installment.id },
        data: { paidAt: installment.paidAt ?? new Date() },
      });
      await tx.paymentReminder.updateMany({
        where: {
          userId: session.user.id,
          sourceKey: { startsWith: `installment:${installment.id}:` },
        },
        data: { paidAt: new Date() },
      });
      await tx.transaction.upsert({
        where: {
          userId_idempotencyKey: {
            userId: session.user.id,
            idempotencyKey: `debt-installment:${installment.id}`,
          },
        },
        create: {
          userId: session.user.id,
          categoryId,
          amount: installment.amount,
          type: 'GIDER',
          date: installment.dueDate,
          description: `${installment.debt.name} taksiti`,
          idempotencyKey: `debt-installment:${installment.id}`,
        },
        update: {},
      });
      const remaining = await tx.installment.aggregate({
        where: { debtId: installment.debtId, userId: session.user.id, paidAt: null },
        _sum: { amount: true },
      });
      const outstanding = remaining._sum.amount ?? BigInt(0);
      await tx.debt.update({
        where: { id: installment.debtId },
        data: { outstanding, status: outstanding === BigInt(0) ? 'ODENDI' : 'ACIK' },
      });
    });
  } else {
    const rule = await db.recurringRule.findFirst({
      where: { id: idParsed.data, userId: session.user.id, type: 'GIDER', active: true },
    });
    if (!rule)
      return { ok: false, message: 'Tekrarlayan ödeme bulunamadı veya başka kullanıcıya ait.' };

    const occurrence = rule.nextDate;
    const dateKey = occurrence.toISOString().slice(0, 10);
    if (dateKey !== dateParsed.data) {
      return { ok: false, message: 'Bu ödeme dönemi artık güncel değil.' };
    }
    const categoryId = await ensureRecurringCategory(session.user.id, rule.categoryId);
    const idempotencyKey = recurringTransactionKey(rule.id, occurrence, rule.frequency);

    await db.$transaction(async (tx) => {
      const monthStart = new Date(
        Date.UTC(occurrence.getUTCFullYear(), occurrence.getUTCMonth(), 1),
      );
      const nextMonthStart = new Date(
        Date.UTC(occurrence.getUTCFullYear(), occurrence.getUTCMonth() + 1, 1),
      );
      const existingOccurrence =
        rule.frequency === 'AYLIK'
          ? await tx.transaction.findFirst({
              where: {
                userId: session.user.id,
                recurringId: rule.id,
                date: { gte: monthStart, lt: nextMonthStart },
              },
              select: { id: true },
            })
          : null;
      if (!existingOccurrence) {
        await tx.transaction.upsert({
          where: { userId_idempotencyKey: { userId: session.user.id, idempotencyKey } },
          create: {
            userId: session.user.id,
            recurringId: rule.id,
            categoryId,
            amount: rule.amount,
            type: 'GIDER',
            date: occurrence,
            description: rule.name,
            idempotencyKey,
          },
          update: {},
        });
      }
      await tx.paymentReminder.updateMany({
        where: { userId: session.user.id, sourceKey: { startsWith: `recurring:${rule.id}:` } },
        data: { paidAt: new Date() },
      });
      await tx.recurringRule.update({
        where: { id: rule.id },
        data: { nextDate: nextRecurringDate(occurrence, rule.frequency, rule.startDate) },
      });
    });
  }

  revalidateTag(`summary:${session.user.id}`, 'max');
  revalidatePath('/odemeler');
  revalidatePath('/islemler');
  revalidatePath('/');
  return { ok: true, message: 'Ödeme ödendi olarak işlendi; gider kaydedildi.' };
}

export async function savePaymentPreferences(input: unknown): Promise<PaymentActionResult> {
  const session = await requireUser();
  const parsed = z
    .object({
      inApp: z.boolean(),
      email: z.boolean(),
      reminderDays: z.array(z.number().int().min(0).max(30)).max(4),
      quietStart: z
        .string()
        .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
        .nullable(),
      quietEnd: z
        .string()
        .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
        .nullable(),
    })
    .safeParse(input);
  if (!parsed.success) return { ok: false, message: 'Hatırlatma ayarları geçersiz.' };

  await db.user.update({
    where: { id: session.user.id },
    data: {
      inAppNotifications: parsed.data.inApp,
      emailNotifications: parsed.data.email,
      reminderDays: parsed.data.reminderDays,
      quietHoursStart: parsed.data.quietStart,
      quietHoursEnd: parsed.data.quietEnd,
    },
  });
  revalidatePath('/odemeler');
  revalidatePath('/bildirimler');
  revalidatePath('/');
  return { ok: true, message: 'Hatırlatma ayarlarınız kaydedildi.' };
}

export async function markReminderRead(reminderId: unknown): Promise<PaymentActionResult> {
  const session = await requireUser();
  const parsed = z.string().cuid().safeParse(reminderId);
  if (!parsed.success) return { ok: false, message: 'Geçersiz bildirim.' };
  await db.paymentReminder.updateMany({
    where: { id: parsed.data, userId: session.user.id, readAt: null },
    data: { readAt: new Date() },
  });
  revalidatePath('/bildirimler');
  return { ok: true, message: 'Bildirim okundu olarak işaretlendi.' };
}
