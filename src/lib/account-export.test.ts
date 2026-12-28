import { describe, expect, it } from 'vitest';
import { csvCell, csvRow, exportValue } from '@/lib/account-export';

describe('account data export formatting', () => {
  it('quotes CSV cells and doubles embedded quotes', () => {
    expect(csvCell('a,"b"')).toBe('"a,""b"""');
  });

  it.each(['=1+1', '+SUM(A1:A2)', '-2+3', '@SUM(A1:A2)', '  =1+1'])(
    'protects formula-like values such as %s',
    (value) => {
      expect(csvCell(value).startsWith('"\'')).toBe(true);
    },
  );

  it('formats data values and separates CSV fields', () => {
    expect(exportValue(new Date('2026-12-20T12:00:00.000Z'))).toBe('2026-12-20T12:00:00.000Z');
    expect(exportValue(BigInt(123))).toBe('123');
    expect(csvRow(['transactions', 'row-1', 'description', 'Kahve, süt'])).toBe(
      '"transactions","row-1","description","Kahve, süt"\r\n',
    );
  });
});
