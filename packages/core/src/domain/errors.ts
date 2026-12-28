/**
 * ─── Typed domain errors ─────────────────────────────────────────────────────
 * Domain layer throws these; the gateway maps them to HTTP statuses.
 * No HTTP concepts, no Firestore, no `process.env` in this file.
 */

/** Shown when an internal check fails and there is nothing specific the user can fix. */
export const INTERNAL_PROBLEM_MESSAGE =
  "Something went wrong on our side and we couldn't finish this. Please try again. If it keeps happening, contact support.";

/** Shown when a payment cannot be confirmed: paying again could charge the buyer twice. */
export const PAYMENT_PROBLEM_MESSAGE =
  "We couldn't confirm your payment. Please don't pay again. If money was taken from your account, contact support and we'll check it for you.";

/**
 * Base class for all domain errors.
 *
 * `message` is for engineers (logs, workers, tests) and may hold ids or ledger
 * detail. `userMessage` is what a person using the app reads; the gateway sends
 * only this one. They are the same text unless the message is technical.
 */
export class DomainError extends Error {
  /** Stable machine-readable code (v2 contract code shape, lowercase). */
  readonly code: string;
  readonly userMessage: string;

  constructor(message: string, code: string, userMessage: string = message) {
    super(message);
    this.name = new.target.name;
    this.code = code;
    this.userMessage = userMessage;
  }
}

/** Plain names for the internal record names passed to `NotFoundError`. */
const RECORD_NAMES: Readonly<Record<string, string>> = {
  'bank account': 'bank account',
  'complimentary allocation': 'free ticket allocation',
  'complimentary claim': 'free ticket',
  'cover challenge': 'cover request',
  'cover policy proposal': 'cover offer',
  'cover redemption challenge': 'cover request',
  discrepancy: 'finance mismatch',
  'door sale': 'door sale',
  'event code': 'door code',
  'event cover account': 'event cover',
  'event cover capture': 'cover payment',
  'event cover policy': 'cover policy',
  'event cover reservation': 'cover request',
  hold: 'ticket reservation',
  journal: 'payment record',
  'onboarding document': 'document',
  'order for provider dispute': 'order',
  reconciliation: 'finance check',
  'reconciliation discrepancy': 'finance mismatch',
  'refund review': 'refund request',
  rsvp: 'RSVP',
  run: 'finance check',
  scan: 'ticket scan',
  'scanner device': 'scanner phone',
  'scanner session': 'scanner shift',
  'social event': 'event',
  'social guestlist': 'guest list',
  'support ticket': 'support request',
  'ticket extra': 'ticket add-on',
  'ticket tier': 'ticket type',
  'venue availability': 'time slot',
  'venue slot': 'time slot',
  'waitlist entry': 'waitlist spot',
};

/** `BankAccount`, `ticket_tier` and `Ticket tier` all read as plain words. */
function recordName(resource: string): string {
  const words = resource
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replaceAll('_', ' ')
    .toLowerCase();
  return RECORD_NAMES[words] ?? words;
}

function notFoundMessage(resource: string): string {
  return `We couldn't find this ${recordName(resource)}. It may have been removed or changed. Please refresh and try again.`;
}

export class OrganizationNotFoundError extends DomainError {
  constructor(organizationId: string) {
    super(
      `Organization ${organizationId} not found`,
      'organization_not_found',
      notFoundMessage('organization'),
    );
  }
}

export class VenueNotFoundError extends DomainError {
  constructor(venueId: string) {
    super(`Venue ${venueId} not found`, 'venue_not_found', notFoundMessage('venue'));
  }
}

export class SlotRequestNotFoundError extends DomainError {
  constructor(slotRequestId: string) {
    super(
      `Slot request ${slotRequestId} not found`,
      'slot_request_not_found',
      notFoundMessage('slot request'),
    );
  }
}

export class EventNotFoundError extends DomainError {
  constructor(eventId: string) {
    super(`Event ${eventId} not found`, 'event_not_found', notFoundMessage('event'));
  }
}

export class EventNotOnSaleError extends DomainError {
  constructor(message = "Tickets for this event aren't on sale right now.") {
    super(message, 'event_not_on_sale');
  }
}

/** A cancelled or archived event is final, so nothing that belongs to it can be changed. */
export class EventNotEditableError extends DomainError {
  constructor(status: string) {
    super(`This event was ${status}, so it can't be changed.`, 'event_not_editable');
  }
}

export class TicketTierNotFoundError extends DomainError {
  constructor(tierId: string) {
    super(
      `Ticket tier ${tierId} not found`,
      'ticket_tier_not_found',
      notFoundMessage('ticket tier'),
    );
  }
}

export class PromoterAssignmentNotFoundError extends DomainError {
  constructor(assignmentId: string) {
    super(
      `Promoter assignment ${assignmentId} not found`,
      'promoter_assignment_not_found',
      notFoundMessage('promoter assignment'),
    );
  }
}

export class PartnershipNotFoundError extends DomainError {
  constructor(partnershipId: string) {
    super(
      `Partnership ${partnershipId} not found`,
      'partnership_not_found',
      notFoundMessage('partnership'),
    );
  }
}

export class OnboardingRequestNotFoundError extends DomainError {
  constructor(requestId: string) {
    super(
      `Onboarding request ${requestId} not found`,
      'onboarding_request_not_found',
      notFoundMessage('application'),
    );
  }
}

export class ProposalNotFoundError extends DomainError {
  constructor(proposalId: string) {
    super(
      `Proposed action ${proposalId} not found`,
      'proposal_not_found',
      notFoundMessage('request'),
    );
  }
}

export class ForbiddenError extends DomainError {
  constructor(message = "You don't have permission to do this.") {
    super(message, 'forbidden');
  }
}

/**
 * The presented scanner-session token is valid, but the handset it belongs to
 * is no longer authorized by the venue (unbound, or never bound).
 *
 * Its own type rather than a plain `ForbiddenError` because the two must get
 * different answers at the edge. A cross-tenant `ForbiddenError` is masked as
 * a 404 so it cannot confirm that another club's resource exists; this one
 * must stay a plain 403, because the door staff standing there need to be
 * told "this phone is no longer authorized" rather than "no such event" —
 * and there is nothing to hide, since the caller has already proved both
 * tenant membership and a live session.
 */
export class DeviceNotAuthorizedError extends DomainError {
  constructor(
    message = "This phone isn't allowed to scan for this venue. Please ask your manager to approve it.",
  ) {
    super(message, 'device_not_authorized');
  }
}

/** No valid session (B10) — distinct from `ForbiddenError` (valid session, wrong scope). */
export class UnauthorizedError extends DomainError {
  constructor(message = 'Please sign in to continue.') {
    super(message, 'unauthorized');
  }
}

export class VersionConflictError extends DomainError {
  constructor(expectedVersion: number, currentVersion: number) {
    super(
      `Version conflict: expected ${expectedVersion}, current ${currentVersion}`,
      'version_conflict',
      'This was changed after you opened it. Please refresh the page and try again.',
    );
    this.expectedVersion = expectedVersion;
    this.currentVersion = currentVersion;
  }
  readonly expectedVersion: number;
  readonly currentVersion: number;
}

export class StateTransitionError extends DomainError {
  constructor(from: string, to: string, reason?: string) {
    super(
      `Illegal state transition ${from} -> ${to}${reason ? `: ${reason}` : ''}`,
      'state_transition',
      "This can't be done because the status has already changed. Please refresh the page and try again.",
    );
    this.from = from;
    this.to = to;
  }
  readonly from: string;
  readonly to: string;
}

/**
 * A payment was captured but cannot be honoured (the reservation lapsed and the
 * seats are gone), so it was refunded in full. Distinct from a generic refusal
 * so callers can tell a buyer "you have been refunded" instead of "try again".
 */
export class PaymentRefundedError extends DomainError {
  constructor(message: string) {
    super(message, 'payment_refunded');
  }
}

export class InvalidOperationError extends DomainError {
  /** Set when one input field is at fault, so a form can show the message there. */
  readonly fieldErrors: Record<string, string[]> | undefined;

  constructor(message: string, fieldErrors?: Record<string, string[]>, userMessage?: string) {
    super(message, 'invalid_operation', userMessage);
    this.fieldErrors = fieldErrors;
  }
}

/**
 * An internal check failed: a ledger, a payment match or a storage rule. The
 * technical `message` goes to the logs; the user reads `userMessage` instead.
 * Handled everywhere exactly like `InvalidOperationError`.
 */
export class InternalCheckError extends InvalidOperationError {
  constructor(message: string, userMessage: string = INTERNAL_PROBLEM_MESSAGE) {
    super(message, undefined, userMessage);
  }
}

/**
 * The request conflicts with current state (e.g. an RSVP already exists for
 * this user+event). Maps to HTTP 409 with code `conflict` — distinct from
 * `VersionConflictError` (optimistic-locking) and `IdempotencyConflictError`
 * (key reuse): this is a business-rule duplicate, not a concurrency accident.
 */
export class ConflictError extends DomainError {
  /** Set when one input field is at fault, so a form can show the message there. */
  readonly fieldErrors: Record<string, string[]> | undefined;

  constructor(message: string, fieldErrors?: Record<string, string[]>, userMessage?: string) {
    super(message, 'conflict', userMessage);
    this.fieldErrors = fieldErrors;
  }
}

/** `InternalCheckError` for a 409: handled everywhere exactly like `ConflictError`. */
export class InternalConflictError extends ConflictError {
  constructor(message: string, userMessage: string = INTERNAL_PROBLEM_MESSAGE) {
    super(message, undefined, userMessage);
  }
}

/**
 * A capability this deployment has not been configured for (e.g. payments with
 * no Razorpay credentials). Fails closed — the caller gets HTTP 503 rather than
 * the operation running against placeholder credentials.
 */
export class ServiceUnavailableError extends DomainError {
  constructor(message: string, userMessage?: string) {
    super(message, 'service_unavailable', userMessage);
  }
}

/**
 * The payment provider returned an authoritative rejection before accepting
 * the operation. This is deliberately distinct from a transport error: only
 * this outcome permits a caller to release money or entitlement locks.
 */
export class DefiniteProviderFailureError extends DomainError {
  constructor(message = 'Payment provider definitively rejected the operation') {
    super(
      message,
      'provider_rejected',
      "The payment company didn't accept this request. Please try again or contact support.",
    );
  }
}

export class IdempotencyConflictError extends DomainError {
  constructor(idempotencyKey: string) {
    super(
      `Idempotency-Key ${idempotencyKey} was already used with a different request`,
      'idempotency_conflict',
      'This was already sent with different details. Please refresh the page and try again.',
    );
  }
}

export class IdempotencyInFlightError extends DomainError {
  constructor(idempotencyKey: string) {
    super(
      `Request with Idempotency-Key ${idempotencyKey} is already in flight`,
      'idempotency_in_flight',
      "We're already working on this. Please wait a few seconds.",
    );
  }
}

/**
 * A previous attempt with this key already ran and errored at an unknown
 * point — it may have persisted the record before failing (outbox / emit /
 * response-validation), so a retry must NOT re-run it. The client inspects the
 * outcome instead of blindly retrying with the same key.
 */
export class IdempotencyFailedError extends DomainError {
  constructor(idempotencyKey: string) {
    super(
      `A previous attempt with Idempotency-Key ${idempotencyKey} failed partway; re-running it could duplicate the write. Inspect the original response instead of retrying with the same key.`,
      'idempotency_failed',
      "We're not sure if your last attempt went through. Please refresh the page and check before you try again.",
    );
  }
}

export class NotFoundError extends DomainError {
  constructor(resource: string, id: string) {
    super(`${resource} ${id} not found`, 'not_found', notFoundMessage(resource));
  }
}

export class NotificationNotFoundError extends DomainError {
  constructor(notificationId: string) {
    super(
      `Notification ${notificationId} not found`,
      'notification_not_found',
      notFoundMessage('notification'),
    );
  }
}
