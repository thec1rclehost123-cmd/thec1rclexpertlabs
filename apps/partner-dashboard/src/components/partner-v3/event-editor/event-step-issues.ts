import { eventTimingIssue } from '@/lib/events/event-time';
import { eventEndAtFromDraft, eventStartAtFromDraft } from '@/lib/events/venue-event-repository';

import { isPastEventDate } from './event-date-selection';

import type { EventEditorDraft, EventEditorTicketTier } from '@/data/partner-data-source';
import type { FieldIssue } from '@/lib/events/field-issues';

/*
 * Field-aware validation for the event editor steps. Each issue's `field` is the
 * DOM id (or id prefix) of the control it belongs to, so the editor can show the
 * message under that control instead of in one summary box.
 */

export const EVENT_CALENDAR_FIELD = 'event-calendar';
export const EVENT_TIME_FIELD = 'event-time';
export const EVENT_END_TIME_FIELD = 'event-end-time';
export const EVENT_SLOT_FIELD = 'event-slot';
export const HOST_VENUE_FIELD = 'host-event-venue';
export const TICKET_TIERS_FIELD = 'ticket-tiers';
export const PROMOTER_COMPENSATION_FIELD = 'promoter-compensation';
export const PROMOTER_SELECTION_FIELD = 'promoter-selection';
export const GLOBAL_COMMISSION_FIELD = 'global-commission';
export const SALARY_AMOUNT_FIELD = 'salary-amount';

const PAST_DATE_MESSAGE = 'Choose today or a future date.';

export type TicketTierPart = 'name' | 'price' | 'quantity' | 'max' | 'access';

/** `ticket-<id>` is the tier as a whole; every tier field shares that prefix. */
export const ticketField = (tierId: string, part?: TicketTierPart) =>
  part ? `ticket-${tierId}-${part}` : `ticket-${tierId}`;
export const phaseField = (tierId: string, phaseId: string, part: 'name' | 'dates') =>
  `ticket-${tierId}-phase-${phaseId}-${part}`;
export const commissionField = (tierId: string) => `commission-${tierId}`;

export function validateTicketNumbers(
  price: number,
  quantity: number,
  label: string,
  requiresPaidPrice = true,
): string[] {
  return ticketNumberIssues(price, quantity, label, requiresPaidPrice, 'ticket').map(
    (issue) => issue.message,
  );
}

function ticketNumberIssues(
  price: number,
  quantity: number,
  label: string,
  requiresPaidPrice: boolean,
  tierId: string,
): FieldIssue[] {
  const issues: FieldIssue[] = [];
  if (requiresPaidPrice && (!Number.isFinite(price) || price <= 0))
    issues.push({
      field: ticketField(tierId, 'price'),
      message: `Set a valid price for ${label}.`,
    });
  if (!Number.isInteger(quantity) || quantity <= 0)
    issues.push({
      field: ticketField(tierId, 'quantity'),
      message: `Set a valid quantity for ${label}.`,
    });
  return issues;
}

const tierNameKey = (name: string) => name.trim().replace(/\s+/g, ' ').toLowerCase();

/** Tier names are unique per event, ignoring case and extra spaces. */
export function isTierNameTaken(
  name: string,
  otherTiers: readonly Pick<EventEditorTicketTier, 'name'>[],
): boolean {
  const key = tierNameKey(name);
  return key !== '' && otherTiers.some((tier) => tierNameKey(tier.name) === key);
}

export function ticketTierIssues(
  tier: EventEditorTicketTier,
  index: number,
  otherTiers: readonly EventEditorTicketTier[] = [],
): FieldIssue[] {
  const issues: FieldIssue[] = [];
  const tierLabel = tier.name || `tier ${String(index + 1)}`;
  if (!tier.name.trim())
    issues.push({
      field: ticketField(tier.id, 'name'),
      message: `Name ticket tier ${String(index + 1)}.`,
    });
  else if (isTierNameTaken(tier.name, otherTiers))
    issues.push({
      field: ticketField(tier.id, 'name'),
      message: `A ticket tier named "${tier.name.trim()}" already exists. Use a different name.`,
    });
  issues.push(
    ...ticketNumberIssues(
      tier.price,
      tier.quantity,
      tierLabel,
      (tier.accessType ?? 'ENTRY') !== 'RSVP',
      tier.id,
    ),
  );
  const maxPerOrder = tier.maxPerOrder ?? (tier.accessType === 'RSVP' ? 1 : 10);
  if (!Number.isInteger(maxPerOrder) || maxPerOrder < 1 || maxPerOrder > 10)
    issues.push({
      field: ticketField(tier.id, 'max'),
      message: `Max tickets for ${tierLabel} must be between 1 and 10.`,
    });
  if (tier.accessType === 'RSVP' && maxPerOrder !== 1)
    issues.push({
      field: ticketField(tier.id, 'max'),
      message: `Free RSVP ${tierLabel} must be limited to one per order.`,
    });
  if (tier.accessType === 'TABLE' && !tier.tableConfig)
    issues.push({
      field: ticketField(tier.id, 'access'),
      message: `Table configuration is required for ${tierLabel}.`,
    });
  if (
    tier.accessType === 'RSVP' &&
    (tier.pricingPhases?.length || tier.commissionEligible || tier.doorPrice != null)
  )
    issues.push({
      field: ticketField(tier.id),
      message: `RSVP ${tierLabel} cannot have phases, door price, or commission.`,
    });
  (tier.accessType === 'RSVP' ? [] : (tier.pricingPhases ?? [])).forEach((phase, phaseIndex) => {
    if (!phase.name.trim())
      issues.push({
        field: phaseField(tier.id, phase.id, 'name'),
        message: `Name pricing phase ${String(phaseIndex + 1)} in ${tierLabel}.`,
      });
    if (!/^\d{2}-\d{2}$/.test(phase.startDate) || !/^\d{2}-\d{2}$/.test(phase.endDate))
      issues.push({
        field: phaseField(tier.id, phase.id, 'dates'),
        message: `Set valid dates for ${phase.name || `phase ${String(phaseIndex + 1)}`} in ${tierLabel}.`,
      });
  });
  return issues;
}

export function ticketDraftIssues(
  draft: Pick<
    EventEditorDraft,
    'ticketTiers' | 'earlyBirdDiscountPercent' | 'lateArrivalChargePercent'
  >,
): FieldIssue[] {
  const issues: FieldIssue[] = [];
  if (!draft.ticketTiers.length)
    issues.push({ field: TICKET_TIERS_FIELD, message: 'Add at least one ticket tier.' });
  draft.ticketTiers.forEach((tier, index) => {
    // Compare with earlier tiers only, so the repeat is flagged and not the original.
    issues.push(...ticketTierIssues(tier, index, draft.ticketTiers.slice(0, index)));
  });
  const earlyBird = draft.earlyBirdDiscountPercent ?? 0;
  const lateArrival = draft.lateArrivalChargePercent ?? 0;
  if (earlyBird < 0 || earlyBird > 100)
    issues.push({
      field: TICKET_TIERS_FIELD,
      message: 'Early bird discount must be between 0% and 100%.',
    });
  if (lateArrival < 0 || lateArrival > 100)
    issues.push({
      field: TICKET_TIERS_FIELD,
      message: 'Late arrival surcharge must be between 0% and 100%.',
    });
  return issues;
}

export function compensationIssues(draft: EventEditorDraft): FieldIssue[] {
  if (
    !draft.selectedPromoterIds.length ||
    !draft.ticketTiers.some((tier) => tier.accessType !== 'RSVP')
  )
    return [];
  const eligibleTiers = draft.ticketTiers.filter(
    (tier) => tier.accessType !== 'RSVP' && tier.price > 0 && tier.commissionEligible !== false,
  );
  if (!eligibleTiers.length)
    return [
      {
        field: PROMOTER_COMPENSATION_FIELD,
        message:
          'Promoters need at least one paid ticket tier eligible for commission. Add or enable a paid tier, or remove the Promoter assignment.',
      },
    ];
  const issues: FieldIssue[] = [];
  const tierCommissions = draft.tierCommissions ?? {};
  if (
    draft.compensation === 'standard' &&
    (!Number.isInteger(draft.commissionRate) ||
      draft.commissionRate < 0 ||
      draft.commissionRate > 100)
  )
    issues.push({
      field: GLOBAL_COMMISSION_FIELD,
      message: 'Global commission must be a whole number between 0% and 100%.',
    });
  if (draft.compensation === 'custom')
    eligibleTiers.forEach((tier) => {
      const rate = tierCommissions[tier.id];
      if (rate === undefined)
        issues.push({
          field: commissionField(tier.id),
          message: `${tier.name} needs a commission.`,
        });
      else if (!Number.isInteger(rate) || rate < 0 || rate > 100)
        issues.push({
          field: commissionField(tier.id),
          message: `${tier.name} commission must be between 0% and 100%.`,
        });
    });
  if (
    draft.compensation === 'salary' &&
    (draft.salaryAmount === undefined ||
      !Number.isFinite(draft.salaryAmount) ||
      draft.salaryAmount <= 0)
  )
    issues.push({ field: SALARY_AMOUNT_FIELD, message: 'Salary amount must be greater than ₹0.' });
  return issues;
}

export function selectedPromoterIssues(
  draft: Pick<EventEditorDraft, 'selectedPromoterIds'>,
  assignablePromoterIds: ReadonlySet<string>,
): FieldIssue[] {
  return draft.selectedPromoterIds.some((id) => !assignablePromoterIds.has(id))
    ? [
        {
          field: PROMOTER_SELECTION_FIELD,
          message:
            'A selected Promoter is no longer eligible for this Host. Update the Promoter selection.',
        },
      ]
    : [];
}

/**
 * `rejectPastDates` is on when creating: an existing event may already be in the past.
 * `checkTiming` applies the typed start/end rule (end ≠ start; an earlier end
 * clock means the next day, with no maximum length); it is off for the Host slot
 * timeline, which picks the range by dragging inside an open interval.
 */
export function scheduleIssues(
  draft: EventEditorDraft,
  rejectPastDates = false,
  checkTiming = true,
): FieldIssue[] {
  if (!draft.date) return [{ field: EVENT_CALENDAR_FIELD, message: 'Choose an available date.' }];
  if (rejectPastDates && isPastEventDate(draft.date))
    return [{ field: EVENT_CALENDAR_FIELD, message: PAST_DATE_MESSAGE }];
  if (!eventStartAtFromDraft(draft))
    return [{ field: EVENT_TIME_FIELD, message: 'Enter a valid event start time.' }];
  if (draft.endTime?.trim() && !eventEndAtFromDraft(draft))
    return [{ field: EVENT_END_TIME_FIELD, message: 'Enter a valid event end time.' }];
  const timingIssue = checkTiming ? eventTimingIssue(draft) : null;
  if (timingIssue) return [{ field: EVENT_END_TIME_FIELD, message: timingIssue }];
  return [];
}

export function externalVenueIssues(
  draft: EventEditorDraft,
  rejectPastDates = false,
): FieldIssue[] {
  const venue = draft.externalVenue;
  if (!venue) return [];
  const issues: FieldIssue[] = [];
  if (!venue.name.trim()) issues.push({ field: 'external-name', message: 'Enter the venue name.' });
  if (!venue.address.trim())
    issues.push({ field: 'external-address', message: 'Enter the full venue address.' });
  if (!draft.date || !eventStartAtFromDraft(draft))
    issues.push({
      field: draft.date ? 'external-start' : 'external-date',
      message: 'Choose a valid date and start time.',
    });
  else if (rejectPastDates && isPastEventDate(draft.date))
    issues.push({ field: 'external-date', message: PAST_DATE_MESSAGE });
  if (!draft.endTime) issues.push({ field: 'external-end', message: 'Choose an end time.' });
  else {
    const timingIssue = eventTimingIssue(draft);
    if (timingIssue) issues.push({ field: 'external-end', message: timingIssue });
  }
  if (!venue.managerName.trim())
    issues.push({ field: 'external-managerName', message: 'Enter the manager name.' });
  if (!/^\+?[\d\s()-]{10,18}$/.test(venue.managerPhone.trim()))
    issues.push({
      field: 'external-managerPhone',
      message: 'Enter a valid manager phone number.',
    });
  if (venue.managerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(venue.managerEmail))
    issues.push({ field: 'external-managerEmail', message: 'Enter a valid manager email.' });
  if (venue.mapUrl) {
    let mapIssue: string | null = null;
    try {
      if (new URL(venue.mapUrl).protocol !== 'https:') mapIssue = 'Map links must use HTTPS.';
    } catch {
      mapIssue = 'Enter a valid map link.';
    }
    if (mapIssue) issues.push({ field: 'external-mapUrl', message: mapIssue });
  }
  return issues;
}

export function partneredVenueIssues(
  draft: EventEditorDraft,
  selectedSlot: boolean,
  rejectPastDates = false,
): FieldIssue[] {
  // Date and time pickers only appear after a venue is chosen, so ask for the venue first.
  if (!draft.venueId) return [{ field: HOST_VENUE_FIELD, message: 'Choose a partnered venue.' }];
  const issues: FieldIssue[] = [];
  if (!draft.date)
    issues.push({ field: EVENT_CALENDAR_FIELD, message: 'Choose an available date.' });
  else if (rejectPastDates && isPastEventDate(draft.date))
    issues.push({ field: EVENT_CALENDAR_FIELD, message: PAST_DATE_MESSAGE });
  if (!selectedSlot)
    issues.push({ field: EVENT_SLOT_FIELD, message: 'Choose an available venue time.' });
  return issues;
}
