import { revalidatePath, revalidateTag } from 'next/cache';
import { istanbulTarihParcalari } from '@/lib/donem';
import { db } from '@/server/db';

export async function ensureDebtCategory(userId: string) {
  const category = await db.category.upsert({
    where: { userId_name_type: { userId, name: 'Borç/Taksit', type: 'GIDER' } },
    create: {
      userId,
      name: 'Borç/Taksit',
      type: 'GIDER',
      color: '#B45309',
      icon: 'landmark',
      isDefault: true,
    },
    update: { isHidden: false },
    select: { id: true },
  });
  return category.id;
}

export async function syncDueInstallmentExpenses(
  userId: string,
  options: { revalidate?: boolean } = {},
) {
  const { year, month, day } = istanbulTarihParcalari();
  const dueThrough = new Date(Date.UTC(year, month - 1, day, 12));
  const dueInstallments = await db.installment.findMany({
    where: { userId, paidAt: null, dueDate: { lte: dueThrough } },
    include: { debt: { select: { id: true, name: true, status: true } } },
  });
  const activeDueInstallments = dueInstallments.filter((item) => item.debt.status !== 'IPTAL');
  if (activeDueInstallments.length === 0) return 0;

  const categoryId = await ensureDebtCategory(userId);
  const paidAt = new Date();
  const updatedCount = await db.$transaction(async (tx) => {
    const affectedDebtIds = new Set<string>();
    let count = 0;

    for (const installment of activeDueInstallments) {
      const updated = await tx.installment.updateMany({
        where: { id: installment.id, userId, paidAt: null },
        data: { paidAt },
      });
      if (updated.count === 0) continue;

      await tx.paymentReminder.updateMany({
        where: { userId, sourceKey: { startsWith: `installment:${installment.id}:` } },
        data: { paidAt },
      });
      await tx.transaction.upsert({
        where: {
          userId_idempotencyKey: {
            userId,
            idempotencyKey: `debt-installment:${installment.id}`,
          },
        },
        create: {
          userId,
          categoryId,
          amount: installment.amount,
          type: 'GIDER',
          date: installment.dueDate,
          description: `${installment.debt.name} taksiti`,
          idempotencyKey: `debt-installment:${installment.id}`,
        },
        update: {},
      });
      affectedDebtIds.add(installment.debtId);
      count += updated.count;
    }

    for (const debtId of affectedDebtIds) {
      const remaining = await tx.installment.aggregate({
        where: { debtId, userId, paidAt: null },
        _sum: { amount: true },
        _count: { _all: true },
      });
      await tx.debt.updateMany({
        where: { id: debtId, userId, status: { not: 'IPTAL' } },
        data: {
          outstanding: remaining._sum.amount ?? BigInt(0),
          status: remaining._count._all === 0 ? 'ODENDI' : 'ACIK',
        },
      });
    }

    return count;
  });

  if (updatedCount > 0 && options.revalidate !== false) {
    revalidatePath('/borclar');
    revalidatePath('/islemler');
    revalidatePath('/butce');
    revalidatePath('/odemeler');
    revalidatePath('/');
    revalidateTag(`summary:${userId}`, 'max');
  }

  return updatedCount;
}
