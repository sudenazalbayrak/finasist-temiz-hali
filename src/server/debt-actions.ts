'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { z } from 'zod';
import { debtSchema } from '@/lib/debt-validation';
import { createInstallmentAmounts, createInstallmentDates } from '@/lib/installment-plan';
import { requireUser } from '@/server/auth';
import { db } from '@/server/db';
import { ensureDebtCategory, syncDueInstallmentExpenses } from '@/server/debt-sync';

export type DebtActionResult = {
  ok: boolean;
  message: string;
  fieldErrors?: Record<string, string[]>;
  debtId?: string;
};

function invalidDebtInput(error: z.ZodError): DebtActionResult {
  return {
    ok: false,
    message: 'Bilgileri kontrol edip tekrar deneyin.',
    fieldErrors: z.flattenError(error).fieldErrors,
  };
}

export async function saveDebt(input: unknown): Promise<DebtActionResult> {
  const session = await requireUser();
  const parsed = debtSchema.safeParse(input);
  if (!parsed.success) return invalidDebtInput(parsed.error);
  if (!parsed.data.idempotencyKey && !parsed.data.id) {
    return { ok: false, message: 'Borç kaydedilemedi; lütfen tekrar deneyin.' };
  }

  const interestRate = parsed.data.interestRate ?? 0;
  const totalWithInterest =
    interestRate > 0
      ? Math.round(parsed.data.principal * (1 + interestRate / 100))
      : parsed.data.principal;

  const amounts = createInstallmentAmounts(totalWithInterest, parsed.data.installmentCount);
  const dates = createInstallmentDates(parsed.data.firstDueDate, parsed.data.installmentCount);
  const firstDue = dates[0];
  const data = {
    name: parsed.data.name,
    type: parsed.data.type,
    principal: BigInt(totalWithInterest),
    outstanding: BigInt(totalWithInterest),
    creditor: parsed.data.creditor || null,
    dueDate: firstDue,
    installmentCount: parsed.data.installmentCount,
    monthlyAmount: BigInt(amounts[0] ?? parsed.data.monthlyAmount),
    interestRate: parsed.data.interestRate ?? null,
    restructuringNote: parsed.data.restructuringNote || null,
    note: parsed.data.note || null,
    status: 'ACIK' as const,
  };

  if (parsed.data.id) {
    const debt = await db.debt.findFirst({
      where: { id: parsed.data.id, userId: session.user.id },
      select: { id: true },
    });
    if (!debt) return { ok: false, message: 'Borç bulunamadı veya başka kullanıcıya ait.' };

    await db.$transaction(async (tx) => {
      // Eski taksitlere ait /islemler gider kayıtlarını temizle (üst üste birikmesin)
      const oldInstallments = await tx.installment.findMany({
        where: { debtId: debt.id, userId: session.user.id },
        select: { id: true },
      });
      if (oldInstallments.length > 0) {
        await tx.transaction.deleteMany({
          where: {
            userId: session.user.id,
            idempotencyKey: { in: oldInstallments.map((i) => `debt-installment:${i.id}`) },
          },
        });
      }

      await tx.debt.update({
        where: { id: debt.id },
        data,
      });
      await tx.installment.deleteMany({ where: { debtId: debt.id, userId: session.user.id } });
      await tx.installment.createMany({
        data: dates.map((dueDate, index) => ({
          userId: session.user.id,
          debtId: debt.id,
          amount: BigInt(amounts[index] ?? 0),
          dueDate,
        })),
      });
    });
    await syncDueInstallmentExpenses(session.user.id, { revalidate: false });
    revalidatePath('/borclar');
    revalidatePath('/islemler');
    revalidatePath('/butce');
    revalidatePath('/odemeler');
    revalidateTag(`summary:${session.user.id}`, 'max');
    revalidatePath('/');
    return { ok: true, message: 'Borç ve taksit planı güncellendi.', debtId: debt.id };
  }

  const debt = await db.debt.upsert({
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
      installments: {
        createMany: {
          data: dates.map((dueDate, index) => ({
            userId: session.user.id,
            amount: BigInt(amounts[index] ?? 0),
            dueDate,
          })),
        },
      },
    },
    select: { id: true },
  });
  await syncDueInstallmentExpenses(session.user.id, { revalidate: false });

  revalidatePath('/borclar');
  revalidatePath('/islemler');
  revalidatePath('/butce');
  revalidatePath('/odemeler');
  revalidateTag(`summary:${session.user.id}`, 'max');
  revalidatePath('/');
  return { ok: true, message: 'Borç ve taksit planı eklendi.', debtId: debt.id };
}

export async function deleteDebt(debtId: unknown): Promise<DebtActionResult> {
  const session = await requireUser();
  const parsed = z.string().cuid().safeParse(debtId);
  if (!parsed.success) return { ok: false, message: 'Geçersiz borç kimliği.' };

  const oldInstallments = await db.installment.findMany({
    where: { debtId: parsed.data, userId: session.user.id },
    select: { id: true },
  });

  const [, deleted] = await db.$transaction([
    db.transaction.deleteMany({
      where: {
        userId: session.user.id,
        idempotencyKey: { in: oldInstallments.map((i) => `debt-installment:${i.id}`) },
      },
    }),
    db.debt.deleteMany({
      where: { id: parsed.data, userId: session.user.id },
    }),
  ]);

  if (deleted.count !== 1)
    return { ok: false, message: 'Borç bulunamadı veya başka kullanıcıya ait.' };

  revalidatePath('/borclar');
  revalidatePath('/islemler');
  revalidatePath('/butce');
  revalidatePath('/odemeler');
  revalidateTag(`summary:${session.user.id}`, 'max');
  revalidatePath('/');
  return { ok: true, message: 'Borç ve bağlı taksit giderleri silindi.' };
}

export async function setInstallmentPaid(
  debtId: unknown,
  installmentId: unknown,
  createExpense: boolean,
): Promise<DebtActionResult> {
  const session = await requireUser();
  const debtParsed = z.string().cuid().safeParse(debtId);
  const installmentParsed = z.string().cuid().safeParse(installmentId);
  if (!debtParsed.success || !installmentParsed.success) {
    return { ok: false, message: 'Geçersiz borç veya taksit kimliği.' };
  }

  const installment = await db.installment.findFirst({
    where: { id: installmentParsed.data, debtId: debtParsed.data, userId: session.user.id },
    include: { debt: { select: { id: true, name: true, status: true } } },
  });
  if (!installment) return { ok: false, message: 'Taksit bulunamadı veya başka kullanıcıya ait.' };

  await db.$transaction(async (tx) => {
    if (installment.paidAt) {
      await tx.installment.update({ where: { id: installment.id }, data: { paidAt: null } });
      await tx.paymentReminder.updateMany({
        where: {
          userId: session.user.id,
          sourceKey: { startsWith: `installment:${installment.id}:` },
        },
        data: { paidAt: null },
      });
      if (installment.dueDate > new Date()) {
        await tx.transaction.deleteMany({
          where: { userId: session.user.id, idempotencyKey: `debt-installment:${installment.id}` },
        });
      }
    } else {
      await tx.installment.update({ where: { id: installment.id }, data: { paidAt: new Date() } });
      await tx.paymentReminder.updateMany({
        where: {
          userId: session.user.id,
          sourceKey: { startsWith: `installment:${installment.id}:` },
        },
        data: { paidAt: new Date() },
      });
      if (createExpense) {
        const categoryId = await ensureDebtCategory(session.user.id);
        await tx.transaction.upsert({
          where: {
            userId_idempotencyKey: {
              userId: session.user.id,
              idempotencyKey: `debt-installment:${installment.id}`,
            },
          },
          update: {},
          create: {
            userId: session.user.id,
            categoryId,
            amount: installment.amount,
            type: 'GIDER',
            date: installment.dueDate,
            description: `${installment.debt.name} taksiti`,
            idempotencyKey: `debt-installment:${installment.id}`,
          },
        });
      }
    }

    const remaining = await tx.installment.aggregate({
      where: { debtId: installment.debtId, userId: session.user.id, paidAt: null },
      _sum: { amount: true },
      _count: { _all: true },
    });
    const outstanding = remaining._sum.amount ?? BigInt(0);
    if (installment.debt.status !== 'IPTAL') {
      await tx.debt.update({
        where: { id: installment.debtId },
        data: {
          outstanding,
          status: remaining._count._all === 0 ? 'ODENDI' : 'ACIK',
        },
      });
    }
  });

  revalidatePath('/borclar');
  revalidatePath('/islemler');
  revalidatePath('/butce');
  revalidatePath('/odemeler');
  revalidateTag(`summary:${session.user.id}`, 'max');
  revalidatePath('/');
  return {
    ok: true,
    message: installment.paidAt
      ? 'Ödendi işareti geri alındı.'
      : 'Taksit ödendi olarak işaretlendi.',
  };
}

export async function closeDebt(debtId: unknown): Promise<DebtActionResult> {
  const session = await requireUser();
  const parsed = z.string().cuid().safeParse(debtId);
  if (!parsed.success) return { ok: false, message: 'Geçersiz borç kimliği.' };

  const result = await db.debt.updateMany({
    where: { id: parsed.data, userId: session.user.id, status: { not: 'IPTAL' } },
    data: { outstanding: BigInt(0), status: 'ODENDI' },
  });
  if (result.count !== 1)
    return { ok: false, message: 'Borç bulunamadı veya başka kullanıcıya ait.' };
  await db.installment.updateMany({
    where: { debtId: parsed.data, userId: session.user.id, paidAt: null },
    data: { paidAt: new Date() },
  });
  revalidatePath('/borclar');
  revalidatePath('/islemler');
  revalidatePath('/butce');
  revalidatePath('/odemeler');
  revalidatePath('/');
  return { ok: true, message: 'Borç erken ödeme ile kapatıldı.' };
}