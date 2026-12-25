import type { z } from 'zod';

/**
 * ─── Plain-English validation messages ──────────────────────────────────────
 * Zod's own texts ("Too small: expected string to have >=1 characters") are for
 * developers. `validateV2` passes this function to every parse, so a rule with
 * no message of its own is explained in words a person can act on. A message
 * written on the schema itself always wins over this one.
 */

/** Sent by the app, never typed by the user: refreshing is the only useful advice. */
const APP_FIELDS = new Set([
  'contextToken',
  'cursor',
  'expectedVersion',
  'idempotency-key',
  'idempotencyKey',
  'if-match',
  'schemaVersion',
  'sha256',
  'storagePath',
  'x-organization-id',
  'x-scanner-session-token',
  'x-ticket-access-grant-id',
]);
const APP_FIELD_MESSAGE =
  'Something is missing or out of date on this page. Please refresh it and try again.';

/** Names that a person would not guess from the field name alone. */
const FIELD_NAMES: Readonly<Record<string, string>> = {
  accountHolder: 'Account holder name',
  avatarUrl: 'Profile photo',
  bio: 'About',
  code: 'Code',
  coverUrl: 'Cover image',
  discountFundingOwner: 'Who pays for the discount',
  displayName: 'Name',
  documentNumber: 'Document number',
  endAt: 'End time',
  endsAt: 'End time',
  gst: 'GST number',
  handle: 'Username',
  hostOrganizationId: 'Host',
  idNumber: 'ID number',
  idToken: 'Phone verification',
  idType: 'ID type',
  ifscCode: 'IFSC code',
  imageUrl: 'Image',
  lat: 'Location',
  limit: 'Page size',
  lng: 'Location',
  mapUrl: 'Map link',
  maxPerOrder: 'Most tickets per order',
  maxPerUser: 'Most tickets per person',
  minPerOrder: 'Fewest tickets per order',
  pan: 'PAN',
  photoUrl: 'Photo',
  postalCode: 'PIN code',
  posterUrl: 'Poster',
  proofToken: 'Phone verification',
  q: 'Search text',
  slug: 'Link name',
  startAt: 'Start time',
  startsAt: 'Start time',
  tableConfig: 'Table details',
  tierId: 'Ticket type',
  tierIds: 'Ticket types',
  tierName: 'Ticket type name',
  tiers: 'Ticket types',
  url: 'Link',
  vanitySlug: 'Link name',
  venueOrganizationId: 'Venue',
  youtubeUrl: 'YouTube link',
  zip: 'PIN code',
};

/** `priceInPaise` → "Price", `contactPerson` → "Contact person", `salesStartAt` → "Sales start time". */
function fieldName(path: readonly PropertyKey[] | undefined): string | undefined {
  const key = (path ?? []).filter((part): part is string => typeof part === 'string').at(-1);
  if (key === undefined) return undefined;
  const known = FIELD_NAMES[key];
  if (known) return known;
  const words = key
    .replace(/([a-z])At$/, '$1Time')
    .replace(/(InPaise|Paise|Ids?|Url)$/, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replace(/[_-]+/g, ' ')
    .trim()
    .toLowerCase();
  return words === '' ? undefined : words.charAt(0).toUpperCase() + words.slice(1);
}

function isMoney(path: readonly PropertyKey[] | undefined): boolean {
  return String(path?.at(-1) ?? '').endsWith('Paise');
}

/** Money is stored in paise but typed and read in rupees. */
function amount(value: unknown, money: boolean): string {
  const number = Number(value);
  return money
    ? `₹${(number / 100).toLocaleString('en-IN')}`
    : Number.isFinite(number)
      ? number.toLocaleString('en-IN')
      : String(value);
}

function plural(count: unknown, word: string): string {
  return `${String(count)} ${word}${Number(count) === 1 ? '' : 's'}`;
}

function typeMessage(name: string, expected: string): string {
  switch (expected) {
    case 'number':
      return `${name} must be a number.`;
    case 'int':
      return `${name} must be a whole number.`;
    case 'boolean':
      return `${name} must be yes or no.`;
    case 'date':
      return `${name} must be a valid date.`;
    case 'string':
      return `${name} must be text.`;
    default:
      return `${name} is not in the right format.`;
  }
}

function formatMessage(name: string, format: string): string {
  switch (format) {
    case 'email':
      return 'Please enter a valid email address, like name@example.com.';
    case 'url':
      return `${name} must be a full web link, like https://example.com.`;
    case 'datetime':
      return `${name} must be a valid date and time.`;
    case 'date':
      return `${name} must be a valid date.`;
    case 'time':
      return `${name} must be a valid time.`;
    default:
      return `${name} is not in the right format. Please check it.`;
  }
}

export const friendlyValidationMessage: z.core.$ZodErrorMap = (issue) => {
  const key = issue.path?.at(-1);
  if (typeof key === 'string' && APP_FIELDS.has(key)) return APP_FIELD_MESSAGE;

  const field = fieldName(issue.path);
  const name = field ?? 'This';
  const money = isMoney(issue.path);

  switch (issue.code) {
    case 'invalid_type':
      if (issue.input === undefined || issue.input === null || issue.input === '') {
        return field ? `${field} is required.` : 'Please fill in the required details.';
      }
      return typeMessage(name, issue.expected);
    case 'too_small': {
      const min = issue.minimum;
      if (issue.origin === 'string') {
        if (issue.exact) return `${name} must be exactly ${plural(min, 'character')}.`;
        return Number(min) <= 1
          ? `${name} is required.`
          : `${name} must be at least ${plural(min, 'character')}.`;
      }
      if (issue.origin === 'array' || issue.origin === 'set') {
        return Number(min) <= 1
          ? `${name}: please add at least one.`
          : `${name}: please add at least ${String(min)}.`;
      }
      if (issue.origin === 'date') return `${name} is too early.`;
      if (issue.origin === 'number' || issue.origin === 'int' || issue.origin === 'bigint') {
        return issue.inclusive === false
          ? `${name} must be more than ${amount(min, money)}.`
          : `${name} must be ${amount(min, money)} or more.`;
      }
      return `${name} is too small.`;
    }
    case 'too_big': {
      const max = issue.maximum;
      if (issue.origin === 'string') {
        return issue.exact
          ? `${name} must be exactly ${plural(max, 'character')}.`
          : `${name} must be ${plural(max, 'character')} or fewer.`;
      }
      if (issue.origin === 'array' || issue.origin === 'set') {
        return `${name}: you can add up to ${String(max)}.`;
      }
      if (issue.origin === 'date') return `${name} is too late.`;
      if (issue.origin === 'number' || issue.origin === 'int' || issue.origin === 'bigint') {
        return issue.inclusive === false
          ? `${name} must be less than ${amount(max, money)}.`
          : `${name} must be ${amount(max, money)} or less.`;
      }
      return `${name} is too large.`;
    }
    case 'invalid_format':
      return issue.input === '' ? `${name} is required.` : formatMessage(name, issue.format);
    case 'not_multiple_of':
      return issue.divisor === 1
        ? `${name} must be a whole number.`
        : `${name} must be in steps of ${amount(issue.divisor, money)}.`;
    case 'invalid_value':
      return issue.input === undefined || issue.input === null || issue.input === ''
        ? `${name} is required.`
        : `${name}: please choose one of the available options.`;
    case 'unrecognized_keys':
      return `These details can't be used here: ${issue.keys
        .map((extra) => fieldName([extra]) ?? extra)
        .join(', ')}.`;
    case 'custom':
    case 'invalid_union':
    case 'invalid_key':
    case 'invalid_element':
    default:
      return field
        ? `${field} is not valid. Please check it.`
        : 'Some details are not valid. Please check them and try again.';
  }
};
