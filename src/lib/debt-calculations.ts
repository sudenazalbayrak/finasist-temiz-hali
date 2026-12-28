export function getOverdueDays(dueDate: string, today: Date = new Date()) {
  const todayValue = new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate(), 12));
  const due = new Date(`${dueDate}T12:00:00.000Z`);
  if (due >= todayValue) return 0;
  return Math.floor((todayValue.getTime() - due.getTime()) / 86_400_000);
}

export function getDebtProgress(totalCount: number, paidCount: number) {
  if (!Number.isInteger(totalCount) || totalCount < 1) return 0;
  return Math.round((Math.max(0, paidCount) / totalCount) * 100);
}
