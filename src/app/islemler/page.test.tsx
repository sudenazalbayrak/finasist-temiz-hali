import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  ensureDefaultCategories: vi.fn(),
  syncDueInstallmentExpenses: vi.fn(),
  generateDueRecurringTransactions: vi.fn(),
  db: {
    category: { findMany: vi.fn() },
    transaction: { findMany: vi.fn() },
    recurringRule: { findMany: vi.fn() },
  },
}));

vi.mock('@/server/auth', () => ({ requireUser: mocks.requireUser }));
vi.mock('@/server/transaction-actions', () => ({
  ensureDefaultCategories: mocks.ensureDefaultCategories,
}));
vi.mock('@/server/debt-sync', () => ({
  syncDueInstallmentExpenses: mocks.syncDueInstallmentExpenses,
}));
vi.mock('@/server/recurring-generator', () => ({
  generateDueRecurringTransactions: mocks.generateDueRecurringTransactions,
}));
vi.mock('@/server/db', () => ({ db: mocks.db }));
vi.mock('@/components/transaction-manager', () => ({
  TransactionManager: () => null,
}));

import TransactionsPage from './page';

beforeEach(() => {
  vi.setSystemTime(new Date('2026-12-26T10:00:00.000Z'));
  mocks.requireUser.mockResolvedValue({ user: { id: 'user-1' } });
  mocks.ensureDefaultCategories.mockResolvedValue(undefined);
  mocks.syncDueInstallmentExpenses.mockResolvedValue(undefined);
  mocks.generateDueRecurringTransactions.mockResolvedValue(undefined);
  mocks.db.category.findMany.mockResolvedValue([]);
  mocks.db.transaction.findMany.mockResolvedValue([]);
  mocks.db.recurringRule.findMany.mockResolvedValue([]);
});

describe('işlem listesi tarih sınırı', () => {
  it('varsayılan sorguda bugünden sonraki işlemleri dışarıda bırakır', async () => {
    await TransactionsPage({ searchParams: Promise.resolve({}) });

    expect(mocks.db.transaction.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          date: { lt: new Date('2026-12-27T00:00:00.000Z') },
        }),
      }),
    );
  });

  it('yıl filtresinde üretimi bugünü aşmayacak şekilde sınırlar', async () => {
    await TransactionsPage({ searchParams: Promise.resolve({ donem: 'year' }) });

    expect(mocks.generateDueRecurringTransactions).toHaveBeenCalledWith(
      new Date('2026-12-26T10:00:00.000Z'),
      'user-1',
      { revalidate: false },
    );
    expect(mocks.db.transaction.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          date: {
            gte: new Date('2026-01-01T00:00:00.000Z'),
            lt: new Date('2026-12-27T00:00:00.000Z'),
          },
        }),
      }),
    );
  });
});
