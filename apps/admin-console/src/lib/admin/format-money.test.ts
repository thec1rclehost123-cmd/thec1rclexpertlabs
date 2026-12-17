import { describe, expect, it } from 'vitest';

import { formatPaise } from '@/lib/admin/format';

// Intl inserts a plain space or none after ₹ depending on the ICU build; the
// style under test is the digits, grouping and decimals, so normalise it out.
const fmt = (paise: number) => formatPaise(paise).replace(/\s/g, '');

describe('formatPaise — the one money style', () => {
  it('always shows two decimals, exact to the paisa', () => {
    expect(fmt(304780)).toBe('₹3,047.80');
    expect(fmt(217700)).toBe('₹2,177.00');
    expect(fmt(108850)).toBe('₹1,088.50');
  });

  it('never rounds small amounts to whole rupees', () => {
    expect(fmt(50)).toBe('₹0.50');
    expect(fmt(1)).toBe('₹0.01');
    expect(fmt(0)).toBe('₹0.00');
  });

  it('uses Indian digit grouping for large amounts', () => {
    expect(fmt(123456750)).toBe('₹12,34,567.50');
  });
});
