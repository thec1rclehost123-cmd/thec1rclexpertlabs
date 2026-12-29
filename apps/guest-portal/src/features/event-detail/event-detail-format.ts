import type { EventDetailFixture, EventDetailTicketTier } from './types/event-detail.types';

const ZONE = 'Asia/Kolkata';
const HALF_YEAR_MS = 183 * 24 * 60 * 60 * 1000;

const dayFormatter = new Intl.DateTimeFormat('en-IN', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: ZONE,
});
const shortDayFormatter = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  timeZone: ZONE,
});
const yearFormatter = new Intl.DateTimeFormat('en-IN', { year: 'numeric', timeZone: ZONE });
const clockFormatter = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: ZONE,
});
/** Whole rupees stay short. Anything else shows its paise, because this is what a guest is charged. */
const moneyFormatter = new Intl.NumberFormat('en-IN', {
  currency: 'INR',
  minimumFractionDigits: 2,
  style: 'currency',
  trailingZeroDisplay: 'stripIfInteger',
});

export function formatMoney(amountPaise: number): string {
  return moneyFormatter.format(amountPaise / 100);
}

/** Saturday, 2 January. The year is added when the night is far enough away to be misread. */
export function formatEventDay(value: string, now = Date.now()): string {
  const date = new Date(value);
  const day = dayFormatter.format(date);
  return Math.abs(date.getTime() - now) > HALF_YEAR_MS
    ? `${day} ${yearFormatter.format(date)}`
    : day;
}

export function formatShortDay(value: string): string {
  return shortDayFormatter.format(new Date(value));
}

/** Turns a 24-hour clock such as 22:00 or 09:30 into 10 PM or 9:30 AM. */
export function formatClock(clock: string): string {
  const [hours = 0, minutes = 0] = clock.split(':').map(Number);
  const past = minutes === 0 ? '' : `:${String(minutes).padStart(2, '0')}`;
  return `${String(hours % 12 || 12)}${past} ${hours < 12 ? 'AM' : 'PM'}`;
}

export function formatEventTime(value: string): string {
  return formatClock(clockFormatter.format(new Date(value)));
}

const ONE_NIGHT_MS = 18 * 60 * 60 * 1000;

/** Just the time when it belongs to the same night, so 1 AM needs no date. Otherwise the day too. */
function timeOnNight(value: string, startsAt: string): string {
  const time = formatEventTime(value);
  return Math.abs(Date.parse(value) - Date.parse(startsAt)) < ONE_NIGHT_MS
    ? time
    : `${time}, ${formatShortDay(value)}`;
}

export function isTierAvailable(tier: EventDetailTicketTier): boolean {
  return (
    (tier.availabilityStatus === undefined || tier.availabilityStatus === 'available') &&
    (tier.availableQuantity === undefined || tier.availableQuantity > 0)
  );
}

export interface EventFact {
  readonly label: string;
  readonly value: string;
}

/** What a guest can expect if they change their mind. */
export function refundRule(policy: NonNullable<EventDetailFixture['refundPolicy']>): string {
  if (policy.kind === 'no_refunds') return 'No refunds for this night.';
  const fee = 'Each request is checked. The booking fee is not refunded.';
  return policy.kind === 'until_cutoff'
    ? `You can ask until ${formatEventTime(policy.cutoffAt)}, ${formatShortDay(policy.cutoffAt)}. ${fee}`
    : `You can ask for a refund in Tickets. ${fee}`;
}

function refundFact(event: EventDetailFixture): string | null {
  if (event.lifecycle === 'cancelled') return 'Everything back, booking fee included.';
  if (event.lifecycle === 'postponed') {
    return 'If you have a ticket, you can ask for a refund in Tickets.';
  }
  const policy = event.refundPolicy;
  const free =
    event.ticketTiers.length > 0 && event.ticketTiers.every((tier) => !tier.price?.amountPaise);
  if (!policy || free) return null;
  return refundRule(policy);
}

/** Only what the host or server actually supplied. Anything missing is left out. */
export function eventFacts(event: EventDetailFixture): EventFact[] {
  const rules = event.entryRules;
  const moving = event.lifecycle === 'postponed';
  const age = rules?.minimumAge
    ? `${String(rules.minimumAge)} and over.${rules.idRequired ? ' Bring a photo ID.' : ''}`
    : rules?.idRequired
      ? 'Bring a photo ID.'
      : null;
  const facts: [string, string | null | undefined][] = [
    [
      'Doors',
      !moving && rules?.doorsOpenAt ? timeOnNight(rules.doorsOpenAt, event.startsAt) : null,
    ],
    [
      'Last entry',
      !moving && rules?.lastEntryAt ? timeOnNight(rules.lastEntryAt, event.startsAt) : null,
    ],
    [
      'Ends',
      !moving && Date.parse(event.endsAt) > Date.parse(event.startsAt)
        ? timeOnNight(event.endsAt, event.startsAt)
        : null,
    ],
    ['Age', age],
    ['Dress code', rules?.dressCode],
    ['Drinks', rules?.alcoholPolicy],
    ['Not allowed', rules?.prohibitedItems.join(', ')],
    ['Access', rules?.accessibilityNotes],
    ['Contact', rules?.supportDetails],
    ['Refunds', refundFact(event)],
  ];
  return facts.flatMap(([label, value]) => (value?.trim() ? [{ label, value: value.trim() }] : []));
}
