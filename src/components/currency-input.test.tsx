import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { CurrencyInput, formatCurrency } from './currency-input';

function TestInput() {
  const [cents, setCents] = useState(125000);
  return (
    <div>
      <CurrencyInput id="amount" value={cents} onChange={setCents} aria-label="İşlem tutarı" />
      <output>{cents}</output>
    </div>
  );
}

describe('CurrencyInput', () => {
  it('kuruşu tr-TR para biçiminde gösterir', () => {
    expect(formatCurrency(125000)).toBe('1.250,00 ₺');
  });

  it('yazılan rakamları kuruş tamsayısına çevirir', () => {
    render(<TestInput />);
    const input = screen.getByRole('textbox', { name: 'İşlem tutarı' });

    fireEvent.focus(input);
    fireEvent.change(input, { target: { value: '125,55' } });

    expect(input).toHaveValue('125,55');
    expect(screen.getByText('12555')).toBeInTheDocument();
  });

  it('girdi odaktan çıktığında para biçimini geri getirir', () => {
    render(<TestInput />);
    const input = screen.getByRole('textbox', { name: 'İşlem tutarı' });

    fireEvent.focus(input);
    fireEvent.blur(input);

    expect(input).toHaveValue('1.250,00 ₺');
  });
});
