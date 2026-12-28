import { generateDueRecurringTransactions } from '@/server/recurring-generator';
import { getClientIp, secretsMatch } from '@/server/request-security';
import { reserveRateLimitAttempt } from '@/server/rate-limit';

export async function POST(request: Request) {
  const secret = process.env.RECURRING_TASK_SECRET;
  const authorization = request.headers.get('authorization');
  if (!secret || !authorization?.startsWith('Bearer ') || !secretsMatch(authorization.slice(7), secret)) {
    return Response.json({ ok: false, message: 'Yetkisiz erişim.' }, { status: 401 });
  }

  const allowed = await reserveRateLimitAttempt({
    scope: 'cron-recurring-tasks',
    identity: await getClientIp(),
    limit: 10,
    windowMs: 60_000,
  });
  if (!allowed) return Response.json({ ok: false, message: 'Çok fazla istek.' }, { status: 429 });

  const result = await generateDueRecurringTransactions();
  return Response.json({ ok: true, ...result });
}
