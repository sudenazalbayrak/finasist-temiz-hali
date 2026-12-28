import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(async () => ({ user: { id: 'user-1' } })),
  transactionAggregate: vi.fn(async ({ where }: { where: { type?: string } }) => ({
    _sum: { amount: where.type === 'GELIR' ? BigInt(1000) : BigInt(210) },
  })),
  transactionGroupBy: vi.fn(async () => [
    { categoryId: 'category-1', _sum: { amount: BigInt(210) }, _count: { _all: 2 } },
  ]),
  queryRaw: vi.fn(async () => [
    { period: new Date('2026-02-01T00:00:00.000Z'), type: 'GELIR' as const, amount: BigInt(1000) },
    { period: new Date('2026-02-01T00:00:00.000Z'), type: 'GIDER' as const, amount: BigInt(210) },
  ]),
  debtAggregate: vi.fn(async () => ({ _sum: { outstanding: BigInt(500) } })),
  installmentAggregate: vi.fn(async () => ({ _sum: { amount: BigInt(100) } })),
  installmentCount: vi.fn(async () => 0),
  installmentFindMany: vi.fn(async () => []),
  budgetFindMany: vi.fn(async () => []),
  categoryFindMany: vi.fn(async () => [{ id: 'category-1', name: 'Market', color: '#1D4ED8' }]),
}));

vi.mock('next/cache', () => ({
  unstable_cache: (callback: (...args: string[]) => Promise<unknown>) => callback,
}));

vi.mock('@/server/auth', () => ({ requireUser: mocks.requireUser }));
vi.mock('@/server/db', () => ({
  db: {
    transaction: { aggregate: mocks.transactionAggregate, groupBy: mocks.transactionGroupBy },
    $queryRaw: mocks.queryRaw,
    debt: { aggregate: mocks.debtAggregate },
    installment: {
      aggregate: mocks.installmentAggregate,
      count: mocks.installmentCount,
      findMany: mocks.installmentFindMany,
    },
    budget: { findMany: mocks.budgetFindMany },
    category: { findMany: mocks.categoryFindMany },
  },
}));

import { getReport } from '@/server/report-actions';

describe('finansal rapor verileri', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('gelir, gider ve net toplamları kuruş bazında döndürür', async () => {
    const report = await getReport({ period: 'ozel', start: '2026-02-01', end: '2026-02-28' });

    expect(report).not.toBeNull();
    expect(report?.income).toBe(1000);
    expect(report?.expense).toBe(210);
    expect(report?.net).toBe(790);
    expect(report?.categories[0]?.name).toBe('Market');
  });

  it('işlemsiz dönemde sıfır toplamlı trend noktası döndürür', async () => {
    mocks.transactionAggregate.mockImplementation(async () => ({ _sum: { amount: BigInt(0) } }));
    mocks.transactionGroupBy.mockResolvedValue([]);
    mocks.queryRaw.mockResolvedValue([]);

    const report = await getReport({ period: 'ozel', start: '2026-02-01', end: '2026-02-28' });

    expect(report?.income).toBe(0);
    expect(report?.expense).toBe(0);
    expect(report?.trend).toEqual([{ label: 'Şub 2026', income: 0, expense: 0 }]);
  });

  it('çok sayıda kategoriyi altı kategori ve Diğer olarak toplar', async () => {
    mocks.transactionAggregate.mockImplementation(
      async ({ where }: { where: { type?: string } }) => ({
        _sum: { amount: where.type === 'GELIR' ? BigInt(1000) : BigInt(210) },
      }),
    );
    mocks.transactionGroupBy.mockResolvedValue(
      Array.from({ length: 20 }, (_, index) => ({
        categoryId: `category-${index}`,
        _sum: { amount: BigInt(20 - index) },
        _count: { _all: 1 },
      })),
    );
    mocks.categoryFindMany.mockResolvedValue(
      Array.from({ length: 20 }, (_, index) => ({
        id: `category-${index}`,
        name: `Kategori ${index + 1}`,
        color: '#1D4ED8',
      })),
    );

    const report = await getReport({ period: 'ozel', start: '2026-02-01', end: '2026-02-28' });

    expect(report?.categories).toHaveLength(7);
    expect(report?.categories[6]).toMatchObject({ name: 'Diğer', amount: 105, count: 14 });
  });

  it('geçersiz takvim tarihlerini sorgulamadan reddeder', async () => {
    const report = await getReport({ period: 'ozel', start: '2026-02-30', end: '2026-03-01' });

    expect(report).toBeNull();
    expect(mocks.transactionAggregate).not.toHaveBeenCalled();
  });
});
