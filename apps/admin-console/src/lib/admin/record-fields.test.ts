import { describe, expect, it } from 'vitest';

import { changedFields, fieldLabel, formatFieldValue } from '@/lib/admin/record-fields';

describe('record fields', () => {
  it('names fields in plain words', () => {
    expect(fieldLabel('organizationId')).toBe('Host ID');
    expect(fieldLabel('grandTotalPaise')).toBe('Grand total');
    expect(fieldLabel('paymentId')).toBe('Payment ID');
  });

  it('formats money, booleans and empty values', () => {
    expect(formatFieldValue('refundedPaise', 217700)).toContain('2,177.00');
    expect(formatFieldValue('isPublic', true)).toBe('Yes');
    expect(formatFieldValue('venueId', null)).toBe('—');
    expect(formatFieldValue('createdAt', '2026-10-28T12:00:00.000Z')).toContain('2026');
  });

  it('lists only the fields that changed', () => {
    expect(
      changedFields({ status: 'active', name: 'A' }, { status: 'suspended', name: 'A' }),
    ).toEqual([{ key: 'status', label: 'Status', before: 'active', after: 'suspended' }]);
    expect(changedFields(null, null)).toEqual([]);
  });
});
