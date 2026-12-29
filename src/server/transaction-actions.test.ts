import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => {
  const tx = {
    recurringRule: { upsert: vi.fn() },
    transaction: { upsert: vi.fn() },
  };
  return {
    requireUser: vi.fn(),
    tx,
    db: {
      $transaction: vi.fn(async (callback: (client: typeof tx) => Promise<void>) => callback(tx)),
      category: { findFirst: vi.fn() },
      transaction: { findFirst: vi.fn(), updateMany: vi.fn(), upsert: tx.transaction.upsert },
      recurringRule: { create: vi.fn(), upsert: tx.recurringRule.upsert },
    },
  };
});

vi.mock('@/server/auth', () => ({ requireUser: mocks.requireUser }));
vi.mock('@/server/db', () => ({ db: mocks.db }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }));

import { revalidatePath } from 'next/cache';
import {
  deleteTransaction,
  restoreTransaction,
  saveRecurringRule,
  saveTransaction,
} from './transaction-actions';

describe('transaction actions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-29T12:00:00.000Z'));
    mocks.requireUser.mockResolvedValue({ user: { id: 'user-1' } });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('denies updating another user transaction', async () => {
    mocks.db.category.findFirst.mockResolvedValue({ id: 'category-1', name: 'Market' });
    mocks.db.transaction.updateMany.mockResolvedValue({ count: 0 });

    const result = await saveTransaction({
      id: 'ckz1234567890123456789012',
      amount: 25000,
      type: 'GIDER',
      categoryId: 'ckz1234567890123456789012',
      date: '2026-12-20',
      description: 'Market',
      note: '',
    });

    expect(result.ok).toBe(false);
  });

  it('requires an idempotency key when creating a transaction', async () => {
    const result = await saveTransaction({
      amount: 25000,
      type: 'GIDER',
      categoryId: 'ckz1234567890123456789012',
      date: '2026-12-20',
      description: 'Market',
      note: '',
    });

    expect(result.ok).toBe(false);
    expect(mocks.db.category.findFirst).not.toHaveBeenCalled();
  });

  it('denies deleting another user transaction', async () => {
    mocks.db.transaction.updateMany.mockResolvedValue({ count: 0 });
    const result = await deleteTransaction('ckz1234567890123456789012');
    expect(result.ok).toBe(false);
  });

  it('denies restoring another user transaction', async () => {
    mocks.db.transaction.updateMany.mockResolvedValue({ count: 0 });
    const result = await restoreTransaction('ckz1234567890123456789012');
    expect(result.ok).toBe(false);
  });

  it('creates a due recurring transaction atomically and revalidates the payment calendar', async () => {
    mocks.db.category.findFirst.mockResolvedValue({ id: 'ckz1234567890123456789012' });
    mocks.tx.recurringRule.upsert.mockResolvedValue({
      id: 'ckz1234567890123456789012',
      frequency: 'AYLIK',
    });

    const result = await saveRecurringRule({
      idempotencyKey: '0e4f4555-8a6d-4d32-9dfd-35c2467c9b7e',
      name: 'Kira',
      amount: 100000,
      type: 'GIDER',
      categoryId: 'ckz1234567890123456789012',
      frequency: 'AYLIK',
      startDate: '2026-12-29',
      endDate: '',
    });

    expect(result.ok).toBe(true);
    expect(mocks.db.$transaction).toHaveBeenCalledTimes(1);
    expect(mocks.tx.transaction.upsert).toHaveBeenCalledWith(expect.objectContaining({
      where: expect.objectContaining({
        userId_idempotencyKey: expect.objectContaining({
          idempotencyKey: 'recurring:ckz1234567890123456789012:2026-12',
        }),
      }),
      create: expect.objectContaining({ type: 'GIDER', date: new Date('2026-12-29T12:00:00.000Z') }),
    }));
    expect(revalidatePath).toHaveBeenCalledWith('/odemeler');
  });

  it('does not create a transaction for a future recurring date', async () => {
    mocks.db.category.findFirst.mockResolvedValue({ id: 'ckz1234567890123456789012' });
    mocks.tx.recurringRule.upsert.mockResolvedValue({
      id: 'ckz1234567890123456789012',
      frequency: 'AYLIK',
    });

    const result = await saveRecurringRule({
      idempotencyKey: '0e4f4555-8a6d-4d32-9dfd-35c2467c9b7e',
      name: 'Kira',
      amount: 100000,
      type: 'GIDER',
      categoryId: 'ckz1234567890123456789012',
      frequency: 'AYLIK',
      startDate: '2026-12-30',
      endDate: '',
    });

    expect(result.ok).toBe(true);
    expect(mocks.db.$transaction).toHaveBeenCalledTimes(1);
    expect(mocks.tx.transaction.upsert).not.toHaveBeenCalled();
  });
});
