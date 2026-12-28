import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const tx = {
    installment: { updateMany: vi.fn(), aggregate: vi.fn() },
    paymentReminder: { updateMany: vi.fn() },
    transaction: { upsert: vi.fn() },
    debt: { updateMany: vi.fn() },
  };
  return {
    tx,
    db: {
      category: { upsert: vi.fn() },
      installment: { findMany: vi.fn() },
      $transaction: vi.fn(async (callback: (transaction: typeof tx) => Promise<number>) => callback(tx)),
    },
  };
});

vi.mock('server-only', () => ({}));
vi.mock('@/server/db', () => ({ db: mocks.db }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }));

import { revalidatePath } from 'next/cache';
import { syncDueInstallmentExpenses } from './debt-sync';

beforeEach(() => {
  vi.clearAllMocks();
  mocks.db.category.upsert.mockResolvedValue({ id: 'category-1' });
  mocks.db.installment.findMany.mockResolvedValue([]);
  mocks.tx.installment.updateMany.mockResolvedValue({ count: 1 });
  mocks.tx.paymentReminder.updateMany.mockResolvedValue({ count: 0 });
  mocks.tx.transaction.upsert.mockResolvedValue({});
  mocks.tx.installment.aggregate.mockResolvedValue({
    _sum: { amount: BigInt(0) },
    _count: { _all: 0 },
  });
  mocks.tx.debt.updateMany.mockResolvedValue({ count: 1 });
});

describe('due installment synchronization', () => {
  it('pays due installments, records each expense idempotently, and closes fully-paid debts', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-26T08:00:00.000Z'));
    mocks.db.installment.findMany.mockResolvedValue([
      {
        id: 'installment-1',
        debtId: 'debt-1',
        amount: BigInt(12000),
        dueDate: new Date('2026-12-25T12:00:00.000Z'),
        debt: { id: 'debt-1', name: 'Kredi', status: 'ACIK' },
      },
      {
        id: 'installment-2',
        debtId: 'debt-1',
        amount: BigInt(12000),
        dueDate: new Date('2026-12-26T12:00:00.000Z'),
        debt: { id: 'debt-1', name: 'Kredi', status: 'ACIK' },
      },
    ]);

    const updated = await syncDueInstallmentExpenses('user-1');

    expect(updated).toBe(2);
    expect(mocks.db.category.upsert).toHaveBeenCalledWith(expect.objectContaining({
      where: { userId_name_type: { userId: 'user-1', name: 'Borç/Taksit', type: 'GIDER' } },
    }));
    expect(mocks.db.installment.findMany).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        userId: 'user-1',
        paidAt: null,
        dueDate: { lte: new Date('2026-12-26T12:00:00.000Z') },
      }),
    }));
    expect(mocks.tx.installment.updateMany).toHaveBeenCalledTimes(2);
    expect(mocks.tx.transaction.upsert).toHaveBeenCalledTimes(2);
    expect(mocks.tx.transaction.upsert).toHaveBeenCalledWith(expect.objectContaining({
      where: {
        userId_idempotencyKey: {
          userId: 'user-1',
          idempotencyKey: 'debt-installment:installment-1',
        },
      },
      update: {},
      create: expect.objectContaining({
        userId: 'user-1',
        type: 'GIDER',
        date: new Date('2026-12-25T12:00:00.000Z'),
      }),
    }));
    expect(mocks.tx.debt.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      where: { id: 'debt-1', userId: 'user-1', status: { not: 'IPTAL' } },
      data: { outstanding: BigInt(0), status: 'ODENDI' },
    }));
    expect(revalidatePath).toHaveBeenCalledWith('/odemeler');
    vi.useRealTimers();
  });

  it('does nothing when there are no unpaid installments due yet', async () => {
    const updated = await syncDueInstallmentExpenses('user-1', { revalidate: false });

    expect(updated).toBe(0);
    expect(mocks.db.category.upsert).not.toHaveBeenCalled();
    expect(mocks.db.$transaction).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it('keeps a debt open and updates its outstanding amount when later installments remain', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-26T08:00:00.000Z'));
    mocks.db.installment.findMany.mockResolvedValue([{
      id: 'installment-1',
      debtId: 'debt-1',
      amount: BigInt(12000),
      dueDate: new Date('2026-12-26T12:00:00.000Z'),
      debt: { id: 'debt-1', name: 'Kredi', status: 'ACIK' },
    }]);
    mocks.tx.installment.aggregate.mockResolvedValue({
      _sum: { amount: BigInt(18000) },
      _count: { _all: 2 },
    });

    await syncDueInstallmentExpenses('user-1', { revalidate: false });

    expect(mocks.tx.debt.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      data: { outstanding: BigInt(18000), status: 'ACIK' },
    }));
    vi.useRealTimers();
  });
});
