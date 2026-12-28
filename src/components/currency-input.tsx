'use client';

import { useState, type ComponentPropsWithoutRef } from 'react';

export function formatCurrency(cents: number): string {
  const safeCents = Number.isSafeInteger(cents) ? cents : 0;
  const amount = new Intl.NumberFormat('tr-TR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(safeCents / 100);
  return `${amount} ₺`;
}

type CurrencyInputProps = Omit<ComponentPropsWithoutRef<'input'>, 'value' | 'onChange'> & {
  value: number;
  onChange: (cents: number) => void;
};

export function CurrencyInput({ value, onChange, id, ...props }: CurrencyInputProps) {
  const [editing, setEditing] = useState(false);
  const displayValue = editing
    ? value === 0
      ? ''
      : (value / 100).toLocaleString('tr-TR', {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
        })
    : formatCurrency(value);

  function handleChange(nextValue: string) {
    const digits = nextValue.replace(/\D/g, '');
    const cents = digits === '' ? 0 : Number.parseInt(digits, 10);
    onChange(Number.isSafeInteger(cents) ? cents : 0);
  }

  return (
    <input
      {...props}
      id={id}
      className="field-control currency-input"
      type="text"
      inputMode="decimal"
      autoComplete="off"
      value={displayValue}
      onFocus={() => setEditing(true)}
      onBlur={() => setEditing(false)}
      onChange={(event) => handleChange(event.currentTarget.value)}
      aria-label={props['aria-label'] ?? 'Para tutarı'}
    />
  );
}
