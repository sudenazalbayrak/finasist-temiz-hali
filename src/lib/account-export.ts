export function csvCell(value: string): string {
  const formulaLike = /^[\u0000-\u0020\uFEFF]*[=+\-@]/.test(value);
  const safeValue = formulaLike ? `'${value}` : value;
  return `"${safeValue.replaceAll('"', '""')}"`;
}

export function csvRow(values: string[]): string {
  return `${values.map(csvCell).join(',')}\r\n`;
}

export function exportValue(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'bigint') return value.toString();
  if (typeof value === 'object') {
    return JSON.stringify(value, (_key, item: unknown) =>
      typeof item === 'bigint' ? item.toString() : item,
    );
  }
  return String(value);
}
