import { db } from '@/server/db';
import { createUnsubscribeToken, sendPaymentReminderEmail } from '@/server/email';
import { revalidatePath, revalidateTag } from 'next/cache';

function dateKey(date: Date) {
  return date.toLocaleDateString('en-CA', { timeZone: 'Europe/Istanbul' });
}

export function isQuietHour(start: string | null, end: string | null, now: Date) {
  if (!start || !end) return false;
  const minute = Number(now.toLocaleTimeString('en-GB', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', hour12: false }).slice(0, 2)) * 60 +
    Number(now.toLocaleTimeString('en-GB', { timeZone: 'Europe/Istanbul', hour: '2-digit', minute: '2-digit', hour12: false }).slice(3, 5));
  const [sh = 0, sm = 0] = start.split(':').map(Number);
  const [eh = 0, em = 0] = end.split(':').map(Number);
  const from = sh * 60 + sm;
  const to = eh * 60 + em;
  return from <= to ? minute >= from && minute < to : minute >= from || minute < to;
}

export async function generatePaymentReminders(referenceDate = new Date()) {
  const users = await db.user.findMany({
    select: {
      id: true,
      email: true,
      emailNotifications: true,
      inAppNotifications: true,
      reminderDays: true,
      quietHoursStart: true,
      quietHoursEnd: true,
    },
  });
  let created = 0;
  let emailed = 0;
  let skipped = 0;
  const affectedUserIds = new Set<string>();

  for (const user of users) {
    if (isQuietHour(user.quietHoursStart, user.quietHoursEnd, referenceDate)) {
      skipped += 1;
      continue;
    }
    const items: Array<{ title: string; amount: bigint | null; dueDate: Date; sourceKey: string }> = [];
    const installments = await db.installment.findMany({
      where: { userId: user.id, paidAt: null },
      include: { debt: { select: { name: true } } },
    });
    for (const installment of installments) {
      const diff = Math.ceil((Date.UTC(installment.dueDate.getUTCFullYear(), installment.dueDate.getUTCMonth(), installment.dueDate.getUTCDate()) -
        Date.UTC(referenceDate.getUTCFullYear(), referenceDate.getUTCMonth(), referenceDate.getUTCDate())) / 86_400_000);
      if (diff <= 0) {
        const category = await db.category.findFirst({
          where: { userId: user.id, name: 'Borç/Taksit', type: 'GIDER', isHidden: false },
          select: { id: true },
        });
        const categoryId = category?.id ?? (await db.category.create({
          data: { userId: user.id, name: 'Borç/Taksit', type: 'GIDER', color: '#B45309', icon: 'landmark', isDefault: true },
          select: { id: true },
        })).id;
        await db.transaction.upsert({
          where: { userId_idempotencyKey: { userId: user.id, idempotencyKey: `debt-installment:${installment.id}` } },
          create: {
            userId: user.id,
            categoryId,
            amount: installment.amount,
            type: 'GIDER',
            date: installment.dueDate,
            description: `${installment.debt.name} taksiti`,
            idempotencyKey: `debt-installment:${installment.id}`,
          },
          update: {},
        });
        affectedUserIds.add(user.id);
      }
      if (diff >= 0 && user.reminderDays.includes(diff)) {
        items.push({ title: `${installment.debt.name} taksiti`, amount: installment.amount, dueDate: installment.dueDate, sourceKey: `installment:${installment.id}:${diff}` });
      }
      if (diff < 0 && diff >= -1) {
        const overdueKey = `installment:${installment.id}:overdue`;
        const existing = await db.paymentReminder.findUnique({ where: { userId_sourceKey: { userId: user.id, sourceKey: overdueKey } } });
        if (!existing) items.push({ title: `${installment.debt.name} taksiti gecikti`, amount: installment.amount, dueDate: installment.dueDate, sourceKey: overdueKey });
      }
    }
    
     const startOfToday = new Date(Date.UTC(referenceDate.getUTCFullYear(), referenceDate.getUTCMonth(), referenceDate.getUTCDate()));
    const recurring = await db.recurringRule.findMany({
      where: { userId: user.id, active: true, type: 'GIDER', nextDate: { gte: startOfToday } },
    });
    for (const rule of recurring) {
      const diff = Math.ceil((Date.UTC(rule.nextDate.getUTCFullYear(), rule.nextDate.getUTCMonth(), rule.nextDate.getUTCDate()) - startOfToday.getTime()) / 86_400_000);
      if (diff >= 0 && (user.reminderDays.includes(diff) || diff <= 30)) {
        items.push({ title: rule.name, amount: rule.amount, dueDate: rule.nextDate, sourceKey: `recurring:${rule.id}:${dateKey(rule.nextDate)}:${diff}` });
      }
    }

    for (const item of items) {
      const existing = await db.paymentReminder.findUnique({
        where: { userId_sourceKey: { userId: user.id, sourceKey: item.sourceKey } },
        select: { id: true, emailAttempts: true, emailStatus: true },
      });
      if (existing) {
        if (user.emailNotifications && existing.emailStatus === 'FAILED' && existing.emailAttempts < 3) {
          try {
            await sendPaymentReminderEmail(user.email, item.title, item.amount, item.dueDate, createUnsubscribeToken(user.id));
            await db.paymentReminder.update({ where: { id: existing.id }, data: { emailStatus: 'SENT', emailAttempts: existing.emailAttempts + 1 } });
            emailed += 1;
          } catch (error) {
            await db.paymentReminder.update({
              where: { id: existing.id },
              data: { emailStatus: 'FAILED', emailAttempts: existing.emailAttempts + 1, lastError: error instanceof Error ? error.message : 'E-posta gönderilemedi.' },
            });
          }
        }
        continue;
      }
      const reminder = await db.paymentReminder.upsert({
        where: { userId_sourceKey: { userId: user.id, sourceKey: item.sourceKey } },
        create: {
          userId: user.id,
          title: item.title,
          amount: item.amount,
          dueDate: item.dueDate,
          notifyAt: referenceDate,
          sourceKey: item.sourceKey,
          channel: user.inAppNotifications ? 'IN_APP' : 'NONE',
          emailStatus: user.emailNotifications ? 'PENDING' : 'DISABLED',
        },
        update: {},
      });
      created += 1;
      if (user.emailNotifications && reminder.emailAttempts < 3) {
        try {
          await sendPaymentReminderEmail(user.email, item.title, item.amount, item.dueDate, createUnsubscribeToken(user.id));
          await db.paymentReminder.update({ where: { id: reminder.id }, data: { emailStatus: 'SENT', emailAttempts: reminder.emailAttempts + 1 } });
          emailed += 1;
        } catch (error) {
          await db.paymentReminder.update({
            where: { id: reminder.id },
            data: { emailStatus: 'FAILED', emailAttempts: reminder.emailAttempts + 1, lastError: error instanceof Error ? error.message : 'E-posta gönderilemedi.' },
          });
        }
      }
    }
  }
  for (const userId of affectedUserIds) {
    revalidateTag(`summary:${userId}`, 'max');
  }
  if (affectedUserIds.size > 0) {
    revalidatePath('/islemler');
  }
  return { usersChecked: users.length, created, emailed, skipped };
}
