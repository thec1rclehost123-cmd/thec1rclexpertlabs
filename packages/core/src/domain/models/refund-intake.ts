import { ConflictError, InvalidOperationError, InternalConflictError } from '../errors.js';

import { freezeEntitlementForRefund } from './entitlement.js';
import { lockOrderForRefund, refundableBalance } from './order.js';

import type { Entitlement } from './entitlement.js';
import type { Event } from './event.js';
import type { Order } from './order.js';
import type { AdminRefundRequest } from './refund-request.js';

export interface RefundIntakeInput {
  request: AdminRefundRequest;
  expectedOrderVersion: number;
  expectedEventVersion?: number;
  /** Every ticket used to evaluate approval requirements, not only refund targets. */
  expectedEntitlementVersions: { id: string; version: number }[];
  now: Date;
}

function intent(request: AdminRefundRequest): string {
  return JSON.stringify({
    actor: request.requestedBy,
    order: request.orderId,
    organization: request.organizationId,
    fingerprint: request.intakeFingerprint,
    remedyFor: request.remedyForRefundRequestId ?? null,
    amount: request.amountPaise,
    scope: request.scope,
    reason: request.reason,
    targets: [...request.targetEntitlementIds].sort(),
    lines: request.ticketLines
      .map(({ tierId, quantity }) => [tierId, quantity])
      .sort((a, b) => JSON.stringify(a).localeCompare(JSON.stringify(b))),
    cause: request.refundCause ?? null,
    policy: request.purchasePolicyVersion ?? null,
    components: Object.entries(request.refundComponents ?? {}).sort(([a], [b]) =>
      a.localeCompare(b),
    ),
  });
}

/** Pure validation/derivation shared by native and memory atomic storage. */
export function prepareRefundIntake(
  input: RefundIntakeInput,
  order: Order | null,
  tickets: Entitlement[],
  existing: AdminRefundRequest | null,
  event?: Event | null,
): { request: AdminRefundRequest; order: Order; entitlements: Entitlement[]; replay: boolean } {
  const request = input.request;
  if (!order || order.id !== request.orderId || order.organizationId !== request.organizationId) {
    throw new InternalConflictError(
      'Refund intake does not match its order',
      "This refund doesn't match its order. Please refresh the page and try again.",
    );
  }
  if (existing) {
    if (
      !request.intakeFingerprint ||
      !existing.intakeFingerprint ||
      intent(existing) !== intent(request)
    ) {
      throw new InternalConflictError(
        'Refund intake id was already used for different intent',
        'This refund was already sent with different details. Please refresh the page and try again.',
      );
    }
    return { request: existing, order, entitlements: [], replay: true };
  }
  if (
    (request.purchasePolicyVersion && input.expectedEventVersion === undefined) ||
    (input.expectedEventVersion !== undefined &&
      (!event || event.id !== order.eventId || event.version !== input.expectedEventVersion))
  ) {
    throw new InternalConflictError(
      'Refund event changed; re-evaluate the authoritative refund cause',
      'The event was updated after this refund was started. Please refresh the page and review the refund again.',
    );
  }
  if (
    !request.intakeFingerprint ||
    request.version !== 1 ||
    request.approvals.length !== 0 ||
    !['pending', 'approved'].includes(request.status) ||
    order.status !== 'paid' ||
    order.version !== input.expectedOrderVersion
  ) {
    throw new InternalConflictError(
      'Refund order changed; re-evaluate intake and approval requirements',
      'The order was updated after this refund was started. Please refresh the page and review the refund again.',
    );
  }
  if (
    !Number.isSafeInteger(request.amountPaise) ||
    request.amountPaise <= 0 ||
    request.amountPaise > refundableBalance(order)
  ) {
    throw new InvalidOperationError("The refund can't be more than the amount left on this order.");
  }
  if (
    request.refundCause === 'fulfillment_failure' &&
    (!order.compensationRequired ||
      order.fulfillmentState !== 'pending' ||
      tickets.length !== 0 ||
      order.refundedPaise !== 0 ||
      request.amountPaise !== order.grandTotalPaise ||
      request.scope !== 'amount_only' ||
      request.targetEntitlementIds.length !== 0)
  )
    throw new InternalConflictError(
      'Capture compensation requires the full unfulfilled purchase without issued admissions',
      'This payment can only be returned in full, and only if no tickets were given.',
    );
  const expected = new Map(
    input.expectedEntitlementVersions.map((ticket) => [ticket.id, ticket.version]),
  );
  if (
    expected.size !== input.expectedEntitlementVersions.length ||
    expected.size !== tickets.length ||
    tickets.some(
      (ticket) =>
        ticket.orderId !== order.id ||
        ticket.eventId !== order.eventId ||
        ticket.organizationId !== order.organizationId ||
        expected.get(ticket.id) !== ticket.version,
    )
  ) {
    throw new InternalConflictError(
      'Refund ticket state changed; re-evaluate intake and approval requirements',
      'A ticket in this refund was updated. Please refresh the page and review the refund again.',
    );
  }
  if (
    tickets.some(
      (ticket) =>
        ticket.status === 'redeemed' ||
        ticket.scanCount > 0 ||
        ticket.ticketAddons?.some((addon) => addon.status === 'redeemed'),
    ) &&
    request.approversRequired < 1
  ) {
    throw new InternalConflictError(
      'Used admission requires a fresh refund approval evaluation',
      'One of these tickets has been used, so the refund needs a new approval.',
    );
  }
  const targets = new Set(request.targetEntitlementIds);
  if (
    targets.size !== request.targetEntitlementIds.length ||
    (request.scope === 'amount_only' && (targets.size !== 0 || request.ticketLines.length !== 0)) ||
    (request.scope === 'ticket_lines' && (targets.size === 0 || request.ticketLines.length === 0))
  ) {
    throw new InvalidOperationError('Please check the tickets you selected for this refund.');
  }
  const selected = tickets.filter((ticket) => targets.has(ticket.id));
  if (
    selected.length !== targets.size ||
    selected.some(
      (ticket) =>
        ticket.status === 'void' || ticket.refundLock != null || Boolean(ticket.pendingTransferId),
    )
  ) {
    throw new ConflictError(
      "Some selected tickets can't be refunded. They may be cancelled, being transferred or already in another refund.",
    );
  }
  if (request.scope === 'ticket_lines') {
    const quantities = new Map<string, number>();
    for (const ticket of selected)
      quantities.set(ticket.tierId, (quantities.get(ticket.tierId) ?? 0) + 1);
    for (const line of request.ticketLines) {
      if (!Number.isSafeInteger(line.quantity) || line.quantity <= 0)
        throw new InvalidOperationError('Please check the number of tickets for this refund.');
      quantities.set(line.tierId, (quantities.get(line.tierId) ?? 0) - line.quantity);
    }
    if ([...quantities.values()].some((quantity) => quantity !== 0))
      throw new ConflictError("The number of tickets doesn't match the tickets you selected.");
  }
  return {
    request,
    order: lockOrderForRefund(order, input.now),
    entitlements: selected.map((ticket) =>
      freezeEntitlementForRefund(ticket, request.id, input.now),
    ),
    replay: false,
  };
}
