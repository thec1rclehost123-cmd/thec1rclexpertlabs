import { formatDateTime, formatPaise } from '@/lib/admin/format';

/** Wire names that do not read well when simply split into words. */
const FIELD_LABELS: Record<string, string> = {
  id: 'ID',
  slug: 'Handle',
  organizationId: 'Host ID',
  ownerId: 'Owner user ID',
  adminOverride: 'Changed by an admin',
  startAt: 'Starts',
  endAt: 'Ends',
  createdAt: 'Created',
  updatedAt: 'Last updated',
  occurredAt: 'When',
};

/** "platformFeePercent" → "Platform fee percent"; "refundedPaise" → "Refunded". */
export function fieldLabel(key: string): string {
  const known = FIELD_LABELS[key];
  if (known !== undefined) {
    return known;
  }
  const words = key
    .replace(/Paise$/, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/\bids?\b/g, (match) => (match === 'id' ? 'ID' : 'IDs'))
    .trim();
  return words === '' ? key : words.charAt(0).toUpperCase() + words.slice(1);
}

export function isIdField(key: string): boolean {
  return key === 'id' || key.endsWith('Id');
}

/** One record value in plain words: money in ₹, dates readable, Yes/No. */
export function formatFieldValue(key: string, value: unknown): string {
  if (value === null || value === undefined || value === '') {
    return '—';
  }
  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No';
  }
  if (typeof value === 'number' && key.endsWith('Paise')) {
    return formatPaise(value);
  }
  if (
    /(At|Until|By|Date)$/.test(key) &&
    ((typeof value === 'number' && value > 1e11) ||
      (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value))) &&
    !Number.isNaN(new Date(value).getTime())
  ) {
    return formatDateTime(new Date(value).toISOString());
  }
  if (typeof value === 'string') {
    return value;
  }
  if (typeof value === 'number' || typeof value === 'bigint') {
    return String(value);
  }
  if (Array.isArray(value)) {
    return value.length === 0 ? '—' : value.map((item) => formatFieldValue(key, item)).join(', ');
  }
  if (typeof value === 'object') {
    const entries = Object.entries(value);
    return entries.length === 0
      ? '—'
      : entries
          .map(([name, inner]) => `${fieldLabel(name)}: ${formatFieldValue(name, inner)}`)
          .join(' · ');
  }
  return '—';
}

export interface FieldChange {
  readonly key: string;
  readonly label: string;
  readonly before: string;
  readonly after: string;
}

/** Fields whose value differs between an audit record's before and after. */
export function changedFields(
  before: Record<string, unknown> | null,
  after: Record<string, unknown> | null,
): FieldChange[] {
  const keys = new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})]);
  return [...keys]
    .filter((key) => JSON.stringify(before?.[key]) !== JSON.stringify(after?.[key]))
    .map((key) => ({
      key,
      label: fieldLabel(key),
      before: formatFieldValue(key, before?.[key]),
      after: formatFieldValue(key, after?.[key]),
    }));
}
