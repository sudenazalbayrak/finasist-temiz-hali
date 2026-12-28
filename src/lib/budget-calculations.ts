export function getBudgetUsagePercent(spent: number, limit: number) {
  if (!Number.isFinite(spent) || !Number.isFinite(limit) || limit <= 0) return 0;
  return Math.max(0, Math.round((spent / limit) * 100));
}

export function getBudgetThreshold(percent: number): 'DİKKAT' | 'LİMİT_DOLDU' | null {
  if (percent >= 100) return 'LİMİT_DOLDU';
  if (percent >= 80) return 'DİKKAT';
  return null;
}

export function getMonthProjection(spent: number, today: Date = new Date()) {
  const year = today.getUTCFullYear();
  const month = today.getUTCMonth();
  const day = today.getUTCDate();
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  if (!Number.isFinite(spent) || spent <= 0) return 0;
  return Math.round((spent * daysInMonth) / Math.max(1, day));
}

export function getMonthlySavingsAmount(
  targetAmount: number,
  savedAmount: number,
  targetDate: string | null,
  today: Date = new Date(),
) {
  const remaining = Math.max(0, targetAmount - savedAmount);
  if (remaining === 0 || !targetDate) return 0;

  const target = new Date(`${targetDate}T12:00:00.000Z`);
  const todayValue = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate(), 12));
  if (!Number.isFinite(target.getTime()) || target <= todayValue) return 0;

  const remainingMonths =
    (target.getUTCFullYear() - todayValue.getUTCFullYear()) * 12 +
    (target.getUTCMonth() - todayValue.getUTCMonth()) +
    1;
  return Math.ceil(remaining / Math.max(1, remainingMonths));
}

export function getGoalProgressPercent(savedAmount: number, targetAmount: number) {
  if (!Number.isFinite(savedAmount) || !Number.isFinite(targetAmount) || targetAmount <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((savedAmount / targetAmount) * 100)));
}

export function getCurrentMonthRange(now: Date = new Date()) {
  const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
  const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 1));
  return { start, end };
}
