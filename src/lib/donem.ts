export type DonemTuru = 'gun' | 'hafta' | 'ay' | 'yil';

export type DonemAraligi = {
  start: Date;
  end: Date;
};

export const ISTANBUL_TIME_ZONE = 'Europe/Istanbul';

export function istanbulTarihParcalari(date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: ISTANBUL_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const value = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((part) => part.type === type)?.value;

  return {
    year: Number(value('year')),
    month: Number(value('month')),
    day: Number(value('day')),
  };
}

export function istanbulTarihAnahtari(date = new Date()) {
  const { year, month, day } = istanbulTarihParcalari(date);
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

export function donemAraligi(
  tur: DonemTuru,
  offset = 0,
  referenceDate = new Date(),
): DonemAraligi {
  const { year, month, day } = istanbulTarihParcalari(referenceDate);

  if (tur === 'gun') {
    const start = new Date(Date.UTC(year, month - 1, day + offset));
    return { start, end: new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate() + 1)) };
  }

  if (tur === 'hafta') {
    const anchor = new Date(Date.UTC(year, month - 1, day + offset * 7));
    const weekday = anchor.getUTCDay();
    const mondayOffset = weekday === 0 ? -6 : 1 - weekday;
    const start = new Date(Date.UTC(anchor.getUTCFullYear(), anchor.getUTCMonth(), anchor.getUTCDate() + mondayOffset));
    return { start, end: new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), start.getUTCDate() + 7)) };
  }

  if (tur === 'ay') {
    const start = new Date(Date.UTC(year, month - 1 + offset, 1));
    return { start, end: new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 1)) };
  }

  const start = new Date(Date.UTC(year + offset, 0, 1));
  return { start, end: new Date(Date.UTC(year + offset + 1, 0, 1)) };
}

export function donemEtiketi(
  tur: DonemTuru,
  offset = 0,
  referenceDate = new Date(),
) {
  const { start, end } = donemAraligi(tur, offset, referenceDate);
  const formatter = new Intl.DateTimeFormat('tr-TR', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  if (tur === 'gun') return formatter.format(start);
  if (tur === 'yil') return String(start.getUTCFullYear());
  if (tur === 'ay') {
    return new Intl.DateTimeFormat('tr-TR', { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(start);
  }
  return `${formatter.format(start)} - ${formatter.format(new Date(end.getTime() - 86_400_000))}`;
}
