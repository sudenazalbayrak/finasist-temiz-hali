import { requireUser } from '@/server/auth';
import { db } from '@/server/db';
import { csvRow, exportValue } from '@/lib/account-export';

const pageSize = 250;
type ExportRecord = { id: string } & Record<string, unknown>;
type ExportDataSet = {
  name: string;
  fetchPage: (afterId: string | null) => Promise<ExportRecord[]>;
};

function jsonStringify(value: unknown): string {
  return JSON.stringify(value, (_key, item: unknown) =>
    typeof item === 'bigint' ? item.toString() : item,
  );
}

export async function GET(request: Request): Promise<Response> {
  const session = await requireUser();
  const userId = session.user.id;
  const profile = await db.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      imageUrl: true,
      currency: true,
      emailNotifications: true,
      theme: true,
      textSize: true,
      highContrast: true,
      timezone: true,
      createdAt: true,
      updatedAt: true,
    },
  });
  if (!profile) return Response.json({ message: 'Hesap bulunamadı.' }, { status: 404 });

  const dataSets: ExportDataSet[] = [
    {
      name: 'categories',
      fetchPage: async (afterId) =>
        (
          await db.category.findMany({
            where: { userId, ...(afterId ? { id: { gt: afterId } } : {}) },
            orderBy: { id: 'asc' },
            take: pageSize,
            select: {
              id: true,
              name: true,
              type: true,
              color: true,
              icon: true,
              isDefault: true,
              createdAt: true,
              updatedAt: true,
            },
          })
        ).map((row) => ({ ...row })),
    },
    {
      name: 'transactions',
      fetchPage: async (afterId) =>
        (
          await db.transaction.findMany({
            where: { userId, ...(afterId ? { id: { gt: afterId } } : {}) },
            orderBy: { id: 'asc' },
            take: pageSize,
            select: {
              id: true,
              categoryId: true,
              recurringId: true,
              amount: true,
              type: true,
              date: true,
              description: true,
              merchant: true,
              createdAt: true,
              updatedAt: true,
            },
          })
        ).map((row) => ({ ...row })),
    },
    {
      name: 'recurringRules',
      fetchPage: async (afterId) =>
        (
          await db.recurringRule.findMany({
            where: { userId, ...(afterId ? { id: { gt: afterId } } : {}) },
            orderBy: { id: 'asc' },
            take: pageSize,
            select: {
              id: true,
              name: true,
              amount: true,
              type: true,
              frequency: true,
              startDate: true,
              nextDate: true,
              endDate: true,
              active: true,
              createdAt: true,
              updatedAt: true,
            },
          })
        ).map((row) => ({ ...row })),
    },
    {
      name: 'debts',
      fetchPage: async (afterId) =>
        (
          await db.debt.findMany({
            where: { userId, ...(afterId ? { id: { gt: afterId } } : {}) },
            orderBy: { id: 'asc' },
            take: pageSize,
            select: {
              id: true,
              name: true,
              type: true,
              principal: true,
              outstanding: true,
              creditor: true,
              dueDate: true,
              status: true,
              createdAt: true,
              updatedAt: true,
            },
          })
        ).map((row) => ({ ...row })),
    },
    {
      name: 'installments',
      fetchPage: async (afterId) =>
        (
          await db.installment.findMany({
            where: { userId, ...(afterId ? { id: { gt: afterId } } : {}) },
            orderBy: { id: 'asc' },
            take: pageSize,
            select: {
              id: true,
              debtId: true,
              amount: true,
              dueDate: true,
              paidAt: true,
              createdAt: true,
              updatedAt: true,
            },
          })
        ).map((row) => ({ ...row })),
    },
    {
      name: 'reminders',
      fetchPage: async (afterId) =>
        (
          await db.paymentReminder.findMany({
            where: { userId, ...(afterId ? { id: { gt: afterId } } : {}) },
            orderBy: { id: 'asc' },
            take: pageSize,
            select: {
              id: true,
              title: true,
              amount: true,
              dueDate: true,
              paidAt: true,
              notifyAt: true,
              createdAt: true,
              updatedAt: true,
            },
          })
        ).map((row) => ({ ...row })),
    },
    {
      name: 'budgets',
      fetchPage: async (afterId) =>
        (
          await db.budget.findMany({
            where: { userId, ...(afterId ? { id: { gt: afterId } } : {}) },
            orderBy: { id: 'asc' },
            take: pageSize,
            select: {
              id: true,
              categoryId: true,
              name: true,
              limit: true,
              periodStart: true,
              periodEnd: true,
              createdAt: true,
              updatedAt: true,
            },
          })
        ).map((row) => ({ ...row })),
    },
    {
      name: 'savingsGoals',
      fetchPage: async (afterId) =>
        (
          await db.savingsGoal.findMany({
            where: { userId, ...(afterId ? { id: { gt: afterId } } : {}) },
            orderBy: { id: 'asc' },
            take: pageSize,
            select: {
              id: true,
              name: true,
              targetAmount: true,
              savedAmount: true,
              targetDate: true,
              createdAt: true,
              updatedAt: true,
            },
          })
        ).map((row) => ({ ...row })),
    },
    {
      name: 'aiInsights',
      fetchPage: async (afterId) =>
        (
          await db.aiInsight.findMany({
            where: { userId, ...(afterId ? { id: { gt: afterId } } : {}) },
            orderBy: { id: 'asc' },
            take: pageSize,
            select: {
              id: true,
              kind: true,
              title: true,
              content: true,
              periodStart: true,
              periodEnd: true,
              createdAt: true,
            },
          })
        ).map((row) => ({ ...row })),
    },
    {
      name: 'aiUsage',
      fetchPage: async (afterId) =>
        (
          await db.aiUsage.findMany({
            where: { userId, ...(afterId ? { id: { gt: afterId } } : {}) },
            orderBy: { id: 'asc' },
            take: pageSize,
            select: {
              id: true,
              date: true,
              requests: true,
              tokens: true,
              createdAt: true,
              updatedAt: true,
            },
          })
        ).map((row) => ({ ...row })),
    },
    {
      name: 'chatMessages',
      fetchPage: async (afterId) =>
        (
          await db.chatMessage.findMany({
            where: { userId, ...(afterId ? { id: { gt: afterId } } : {}) },
            orderBy: { id: 'asc' },
            take: pageSize,
            select: { id: true, role: true, content: true, createdAt: true },
          })
        ).map((row) => ({ ...row })),
    },
    {
      name: 'auditLogs',
      fetchPage: async (afterId) =>
        (
          await db.auditLog.findMany({
            where: { userId, ...(afterId ? { id: { gt: afterId } } : {}) },
            orderBy: { id: 'asc' },
            take: pageSize,
            select: {
              id: true,
              action: true,
              entity: true,
              entityId: true,
              metadata: true,
              ipAddress: true,
              createdAt: true,
            },
          })
        ).map((row) => ({ ...row })),
    },
  ];

  const csv = new URL(request.url).searchParams.get('format') === 'csv';
  const exportedAt = new Date().toISOString();
  const encoder = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        if (csv) {
          controller.enqueue(
            encoder.encode('\uFEFF' + csvRow(['tablo', 'kayit_id', 'alan', 'deger'])),
          );
          controller.enqueue(encoder.encode(csvRow(['meta', '', 'exportedAt', exportedAt])));
          for (const [field, value] of Object.entries(profile)) {
            controller.enqueue(
              encoder.encode(csvRow(['profile', profile.id, field, exportValue(value)])),
            );
          }
          for (const dataSet of dataSets) {
            let afterId: string | null = null;
            while (true) {
              const rows = await dataSet.fetchPage(afterId);
              if (rows.length === 0) break;
              for (const row of rows) {
                for (const [field, value] of Object.entries(row)) {
                  if (field === 'id') continue;
                  controller.enqueue(
                    encoder.encode(csvRow([dataSet.name, row.id, field, exportValue(value)])),
                  );
                }
                afterId = row.id;
              }
              if (rows.length < pageSize) break;
            }
          }
        } else {
          controller.enqueue(
            encoder.encode(
              '{"profile":' +
                jsonStringify(profile) +
                ',"exportedAt":' +
                jsonStringify(exportedAt) +
                ',"data":{',
            ),
          );
          for (const [index, dataSet] of dataSets.entries()) {
            if (index > 0) controller.enqueue(encoder.encode(','));
            controller.enqueue(encoder.encode(jsonStringify(dataSet.name) + ':['));
            let afterId: string | null = null;
            let first = true;
            while (true) {
              const rows = await dataSet.fetchPage(afterId);
              if (rows.length === 0) break;
              for (const row of rows) {
                if (!first) controller.enqueue(encoder.encode(','));
                controller.enqueue(encoder.encode(jsonStringify(row)));
                first = false;
                afterId = row.id;
              }
              if (rows.length < pageSize) break;
            }
            controller.enqueue(encoder.encode(']'));
          }
          controller.enqueue(encoder.encode('}}'));
        }
        controller.close();
      } catch (error) {
        controller.error(error);
      }
    },
  });

  return new Response(body, {
    headers: {
      'Content-Type': csv ? 'text/csv; charset=utf-8' : 'application/json; charset=utf-8',
      'Content-Disposition': csv
        ? 'attachment; filename="finasist-veriler.csv"'
        : 'attachment; filename="finasist-veriler.json"',
      'Cache-Control': 'private, no-store, max-age=0',
      Pragma: 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
