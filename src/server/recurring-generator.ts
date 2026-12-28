import { revalidatePath, revalidateTag } from 'next/cache';
import { db } from '@/server/db';

function clampMonthDay(year: number, month: number, day: number) {
  const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(day, lastDay), 12));
}

export function nextRecurringDate(current: Date, frequency: 'GUNLUK' | 'HAFTALIK' | 'AYLIK' | 'YILLIK', startDate: Date) {
  if (frequency === 'GUNLUK') return new Date(current.getTime() + 86_400_000);
  if (frequency === 'HAFTALIK') return new Date(current.getTime() + 7 * 86_400_000);
  if (frequency === 'AYLIK') {
    const targetMonth = new Date(Date.UTC(current.getUTCFullYear(), current.getUTCMonth() + 1, 1));
    return clampMonthDay(targetMonth.getUTCFullYear(), targetMonth.getUTCMonth(), startDate.getUTCDate());
  }
  return clampMonthDay(current.getUTCFullYear() + 1, current.getUTCMonth(), startDate.getUTCDate());
}

export function recurringTransactionKey(
  ruleId: string,
  occurrence: Date,
  frequency: 'GUNLUK' | 'HAFTALIK' | 'AYLIK' | 'YILLIK',
) {
  const dateKey = occurrence.toISOString().slice(0, 10);
  const periodKey = frequency === 'AYLIK' ? dateKey.slice(0, 7) : dateKey;
  return `recurring:${ruleId}:${periodKey}`;
}

export async function generateDueRecurringTransactions(
  referenceDate = new Date(),
  userId?: string,
  options: { revalidate?: boolean } = {},
) {
  const endOfMonth = new Date(Date.UTC(referenceDate.getUTCFullYear(), referenceDate.getUTCMonth() + 1, 1));
  const rules = await db.recurringRule.findMany({
    where: { active: true, nextDate: { lt: endOfMonth }, ...(userId ? { userId } : {}) },
  });

  let created = 0;
  const affectedUserIds = new Set<string>();
  for (const rule of rules) {
    if (rule.endDate && rule.nextDate > rule.endDate) continue;
    let occurrence = rule.nextDate;
    while (occurrence < endOfMonth && (!rule.endDate || occurrence <= rule.endDate)) {
      const idempotencyKey = recurringTransactionKey(rule.id, occurrence, rule.frequency);
      const occurrenceStart = new Date(Date.UTC(occurrence.getUTCFullYear(), occurrence.getUTCMonth(), occurrence.getUTCDate()));
      const occurrenceEnd = new Date(Date.UTC(occurrence.getUTCFullYear(), occurrence.getUTCMonth(), occurrence.getUTCDate() + 1));
      const existing = await db.transaction.findFirst({
        where: {
          userId: rule.userId,
          recurringId: rule.id,
          date: rule.frequency === 'AYLIK'
            ? {
                gte: new Date(Date.UTC(occurrence.getUTCFullYear(), occurrence.getUTCMonth(), 1)),
                lt: new Date(Date.UTC(occurrence.getUTCFullYear(), occurrence.getUTCMonth() + 1, 1)),
              }
            : { gte: occurrenceStart, lt: occurrenceEnd },
        },
        select: { id: true },
      });
      if (!existing) {
        const result = await db.transaction.createMany({
          data: {
            userId: rule.userId,
            recurringId: rule.id,
            categoryId: rule.categoryId,
            idempotencyKey,
            amount: rule.amount,
            type: rule.type,
            date: occurrence,
            description: rule.name,
          },
          skipDuplicates: true,
        });
        if (result.count > 0) {
          created += result.count;
          affectedUserIds.add(rule.userId);
        }
      }
      occurrence = nextRecurringDate(occurrence, rule.frequency, rule.startDate);
    }
    await db.recurringRule.updateMany({
      where: { id: rule.id, userId: rule.userId, active: true },
      data: { nextDate: occurrence },
    });
  }
  if (options.revalidate !== false) {
    for (const affectedUserId of affectedUserIds) {
      revalidateTag(`summary:${affectedUserId}`, 'max');
    }
    if (rules.length > 0) {
      revalidatePath('/');
      revalidatePath('/odemeler');
    }
    if (created > 0) revalidatePath('/islemler');
  }
  return { rulesChecked: rules.length, created };
}
