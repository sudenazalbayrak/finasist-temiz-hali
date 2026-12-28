export function createInstallmentAmounts(totalCents: number, count: number): number[] {
  if (!Number.isSafeInteger(totalCents) || totalCents < 1) throw new Error('Geçersiz borç tutarı');
  if (!Number.isInteger(count) || count < 1 || count > 120) throw new Error('Geçersiz taksit sayısı');
  const base = Math.floor(totalCents / count);
  const remainder = totalCents - base * count;
  return Array.from({ length: count }, (_, index) => base + (index === count - 1 ? remainder : 0));
}

function daysInMonth(year: number, monthIndex: number) {
  return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
}

export function createInstallmentDates(firstDueDate: string, count: number): Date[] {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(firstDueDate);
  if (!match) throw new Error('Geçersiz vade tarihi');
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const requestedDay = Number(match[3]);
  if (!Number.isInteger(count) || count < 1 || count > 120) throw new Error('Geçersiz taksit sayısı');

  return Array.from({ length: count }, (_, index) => {
    const target = new Date(Date.UTC(year, month + index, 1));
    const targetYear = target.getUTCFullYear();
    const targetMonth = target.getUTCMonth();
    const day = Math.min(requestedDay, daysInMonth(targetYear, targetMonth));
    return new Date(Date.UTC(targetYear, targetMonth, day, 12));
  });
}
