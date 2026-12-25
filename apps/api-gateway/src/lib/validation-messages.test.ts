import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import { friendlyValidationMessage } from './validation-messages.js';

function messageFor(schema: z.ZodType, value: unknown): string | undefined {
  return schema.safeParse(value, { error: friendlyValidationMessage }).error?.issues[0]?.message;
}

describe('friendlyValidationMessage', () => {
  it.each([
    ['a missing field', { displayName: z.string() }, {}, 'Name is required.'],
    ['an empty field', { title: z.string().min(1) }, { title: '' }, 'Title is required.'],
    [
      'text that is too short',
      { password: z.string().min(8) },
      { password: '1' },
      'Password must be at least 8 characters.',
    ],
    [
      'a wrong email',
      { email: z.email() },
      { email: 'abc' },
      'Please enter a valid email address, like name@example.com.',
    ],
    [
      'a wrong number type',
      { quantity: z.number() },
      { quantity: 'x' },
      'Quantity must be a number.',
    ],
    [
      'a part number',
      { quantity: z.number().int() },
      { quantity: 1.5 },
      'Quantity must be a whole number.',
    ],
    [
      'a choice that does not exist',
      { businessType: z.enum(['a', 'b']) },
      { businessType: 'c' },
      'Business type: please choose one of the available options.',
    ],
    [
      'an unexpected date',
      { salesStartAt: z.iso.datetime() },
      { salesStartAt: 'x' },
      'Sales start time must be a valid date and time.',
    ],
  ])('explains %s', (_case, shape, value, expected) => {
    expect(messageFor(z.object(shape), value)).toBe(expected);
  });

  it('shows money limits in rupees, not paise', () => {
    const schema = z.object({ priceInPaise: z.number().max(1_000_000) });
    expect(messageFor(schema, { priceInPaise: 2_000_000 })).toBe('Price must be ₹10,000 or less.');
  });

  it('asks for a refresh when the app, not the user, left something out', () => {
    expect(messageFor(z.object({ 'idempotency-key': z.string() }), {})).toBe(
      'Something is missing or out of date on this page. Please refresh it and try again.',
    );
  });

  it('lists details that are not allowed', () => {
    expect(messageFor(z.strictObject({}), { pricingModel: 1 })).toBe(
      "These details can't be used here: Pricing model.",
    );
  });

  it('keeps a message written on the schema itself', () => {
    const schema = z.object({ code: z.string().regex(/^\d{6}$/, 'The code must be 6 digits.') });
    expect(messageFor(schema, { code: '1' })).toBe('The code must be 6 digits.');
  });
});
