import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
  getSummary: vi.fn(),
  getBudgetOverview: vi.fn(),
  getInsights: vi.fn(),
  generateDueRecurringTransactions: vi.fn(),
  db: {
    installment: { findMany: vi.fn() },
    recurringRule: { findMany: vi.fn() },
  },
}));

vi.mock('@/server/auth', () => ({ requireUser: mocks.requireUser }));
vi.mock('@/server/summary-actions', () => ({ getSummary: mocks.getSummary }));
vi.mock('@/server/budget-actions', () => ({ getBudgetOverview: mocks.getBudgetOverview }));
vi.mock('@/server/insight-actions', () => ({ getInsights: mocks.getInsights }));
vi.mock('@/server/recurring-generator', () => ({
  generateDueRecurringTransactions: mocks.generateDueRecurringTransactions,
}));
vi.mock('@/server/db', () => ({ db: mocks.db }));
vi.mock('@/components/insight-manager', () => ({ InsightCards: () => null }));

import Home from './page';

beforeEach(() => {
  vi.setSystemTime(new Date('2026-12-26T10:00:00.000Z'));
  mocks.requireUser.mockResolvedValue({ user: { id: 'user-1', name: 'Ada' } });
  mocks.getSummary.mockResolvedValue(null);
  mocks.getBudgetOverview.mockResolvedValue({ budgets: [], goals: [], projection: 0 });
  mocks.getInsights.mockResolvedValue([]);
  mocks.generateDueRecurringTransactions.mockResolvedValue(undefined);
  mocks.db.installment.findMany.mockResolvedValue([]);
  mocks.db.recurringRule.findMany.mockResolvedValue([]);
});

describe('ana sayfa tekrarlayan işlem üretimi', () => {
  it('gelecek ay görüntülendiğinde üretim tarihini bugünü aşmayacak şekilde sınırlar', async () => {
    await Home({
      searchParams: Promise.resolve({ donem: 'ay', kaydir: '1' }),
    });

    expect(mocks.generateDueRecurringTransactions).toHaveBeenCalledWith(
      new Date('2026-12-26T10:00:00.000Z'),
      'user-1',
      { revalidate: false },
    );
  });
});
