import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  db: {
    recurringRule: { findMany: vi.fn(), updateMany: vi.fn() },
    transaction: { findFirst: vi.fn(), createMany: vi.fn() },
  },
}));

vi.mock('@/server/db', () => ({ db: mocks.db }));
vi.mock('next/cache', () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }));

import { revalidatePath } from 'next/cache';
import { generateDueRecurringTransactions, nextRecurringDate } from './recurring-generator';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('tekrarlayan işlem tarihleri', () => {
  it('ay sonunu bir sonraki aya düşürür', () => {
    const start = new Date('2026-01-31T12:00:00.000Z');
    const january = new Date('2026-01-31T12:00:00.000Z');
    const february = nextRecurringDate(january, 'AYLIK', start);
    expect(february.toISOString().slice(0, 10)).toBe('2026-02-28');
  });

  it('31 Ocak sonrası yeniden 31 güne döner', () => {
    const start = new Date('2026-01-31T12:00:00.000Z');
    const february = nextRecurringDate(new Date('2026-02-28T12:00:00.000Z'), 'AYLIK', start);
    expect(february.toISOString().slice(0, 10)).toBe('2026-03-31');
  });

  it('oluşturulan işlemler ve güncellenen vadeler için ilgili sayfaları yeniler', async () => {
    mocks.db.recurringRule.findMany.mockResolvedValue([{
      id: 'rule-1',
      userId: 'user-1',
      categoryId: 'category-1',
      name: 'Kira',
      amount: BigInt(100000),
      type: 'GIDER',
      frequency: 'AYLIK',
      startDate: new Date('2026-01-31T12:00:00.000Z'),
      nextDate: new Date('2026-01-31T12:00:00.000Z'),
      endDate: null,
    }]);
    mocks.db.transaction.findFirst.mockResolvedValue(null);
    mocks.db.transaction.createMany.mockResolvedValue({ count: 1 });
    mocks.db.recurringRule.updateMany.mockResolvedValue({ count: 1 });

    const result = await generateDueRecurringTransactions(new Date('2026-01-31T12:00:00.000Z'));

    expect(result).toEqual({ rulesChecked: 1, created: 1 });
    expect(mocks.db.transaction.createMany).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ idempotencyKey: 'recurring:rule-1:2026-01' }),
      skipDuplicates: true,
    }));
    expect(revalidatePath).toHaveBeenCalledWith('/');
    expect(revalidatePath).toHaveBeenCalledWith('/odemeler');
    expect(revalidatePath).toHaveBeenCalledWith('/islemler');
  });

  it('vadesi bu ay gelecek aylık ödemeyi de oluşturup sonraki aya taşır', async () => {
    const rule = {
      id: 'rule-1',
      userId: 'user-1',
      categoryId: 'category-1',
      name: 'Kira',
      amount: BigInt(100000),
      type: 'GIDER',
      frequency: 'AYLIK',
      startDate: new Date('2026-01-20T12:00:00.000Z'),
      nextDate: new Date('2026-01-20T12:00:00.000Z'),
      endDate: null,
    };
    mocks.db.recurringRule.findMany.mockResolvedValue([rule]);
    mocks.db.transaction.findFirst.mockResolvedValue(null);
    mocks.db.transaction.createMany.mockResolvedValue({ count: 1 });
    mocks.db.recurringRule.updateMany.mockResolvedValue({ count: 1 });

    const result = await generateDueRecurringTransactions(new Date('2026-01-01T12:00:00.000Z'));

    expect(result.created).toBe(1);
    expect(mocks.db.transaction.createMany).toHaveBeenCalledTimes(1);
    expect(mocks.db.recurringRule.updateMany).toHaveBeenCalledWith(expect.objectContaining({
      data: { nextDate: new Date('2026-02-20T12:00:00.000Z') },
    }));
  });

  it('aynı aya ait mevcut aylık gideri tekrar oluşturmaz', async () => {
    mocks.db.recurringRule.findMany.mockResolvedValue([{
      id: 'rule-1',
      userId: 'user-1',
      categoryId: 'category-1',
      name: 'Kira',
      amount: BigInt(100000),
      type: 'GIDER',
      frequency: 'AYLIK',
      startDate: new Date('2026-01-20T12:00:00.000Z'),
      nextDate: new Date('2026-01-20T12:00:00.000Z'),
      endDate: null,
    }]);
    mocks.db.transaction.findFirst.mockResolvedValue({ id: 'existing-transaction' });
    mocks.db.recurringRule.updateMany.mockResolvedValue({ count: 1 });

    const result = await generateDueRecurringTransactions(
      new Date('2026-01-01T12:00:00.000Z'),
      'user-1',
      { revalidate: false },
    );

    expect(result.created).toBe(0);
    expect(mocks.db.transaction.createMany).not.toHaveBeenCalled();
    expect(revalidatePath).not.toHaveBeenCalled();
  });
});
