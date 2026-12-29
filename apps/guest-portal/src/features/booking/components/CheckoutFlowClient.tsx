'use client';

import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';

import { isApiClientError } from '@c1rcle/api-client';
import { useSession } from '@c1rcle/auth';
import {
  publicTicketAddonListResponseSchema,
  publicTicketTierListResponseSchema,
  rsvpResponseSchema,
  MAX_CHECKOUT_TICKETS_PER_LINE,
} from '@c1rcle/contracts';

import { AppleButton } from '@/features/auth/components/AppleButton';
import { GoogleButton } from '@/features/auth/components/GoogleButton';
import { EventIcon } from '@/features/event-detail/components/EventIcon';
import {
  EventMessage,
  EventMessageActions,
  messageActionClass,
} from '@/features/event-detail/components/EventMessage';
import {
  usePromoterReferralContext,
  usePromoterReferralContextTokens,
} from '@/features/event-detail/components/PromoterClickTracker';
import { formatMoney } from '@/features/event-detail/event-detail-format';
import { readOnboardingStatus } from '@/features/onboarding/client';
import { useTicketAccessGrantId } from '@/lib/access/use-ticket-access-grant-id';
import { guestDestination } from '@/lib/auth/continue-path';
import { captureGuestReturnFragment } from '@/lib/auth/return-fragment';
import { bffClient } from '@/lib/bff/bff-client';
import { csrfHeaders } from '@/lib/bff/csrf';

import {
  clearPaymentRecovery,
  fetchQuote,
  paidCheckoutDeps,
  pollPaymentRecovery,
} from '../payment/checkout-api';
import { PAYMENT_SUPPORT_MESSAGE, runPaidCheckout } from '../payment/paid-checkout';

import { OrderStep } from './OrderStep';
import styles from './OrderStep.module.css';
import {
  PaymentChecking,
  PaymentFailed,
  PaymentNeedsHelp,
  PaymentRefundPending,
} from './PaymentScreens';
import { TicketStep } from './TicketStep';

import type { BookingEventFixture } from '../types/booking.types';
import type { CheckoutQuoteResponse } from '@c1rcle/contracts';

type CheckoutStep = 1 | 2;
type PayState = 'idle' | 'paying' | 'processing' | 'refund_pending' | 'requires_support';
type QuoteState = 'idle' | 'loading' | 'ready' | 'error';

export function CheckoutFlowClient(props: {
  event: BookingEventFixture;
  initialTierId?: string | undefined;
  eventSlug?: string;
  onClose?: (() => void) | undefined;
}) {
  const accessGrantId = useTicketAccessGrantId();
  const searchParams = useSearchParams();
  if (searchParams.get('waitlist') === '1')
    return (
      <div role="alert">
        <EventMessage
          title="Waitlist checkout is unavailable"
          text="You can still choose from the tickets that are left."
        >
          <EventMessageActions>
            <Link
              href={`/event/${encodeURIComponent(props.eventSlug ?? props.event.id)}`}
              className={messageActionClass}
            >
              Go to the event
            </Link>
          </EventMessageActions>
        </EventMessage>
      </div>
    );
  return (
    <CheckoutFlowClientState
      key={accessGrantId ?? 'public'}
      {...props}
      {...(accessGrantId ? { accessGrantId } : {})}
    />
  );
}

function CheckoutFlowClientState({
  event,
  initialTierId,
  eventSlug = event.eventId,
  accessGrantId,
  onClose,
}: {
  event: BookingEventFixture;
  initialTierId?: string | undefined;
  eventSlug?: string;
  onClose?: (() => void) | undefined;
  accessGrantId?: string;
}) {
  const searchParams = useSearchParams();
  const pathname = usePathname();
  const router = useRouter();
  const { user } = useSession();
  const requestedTier = initialTierId ?? searchParams.get('tier') ?? undefined;
  const upgradeFromEntitlementId = searchParams.get('upgradeFromEntitlementId') ?? undefined;
  const [unlockedTiers, setUnlockedTiers] = useState<BookingEventFixture['ticketTiers']>([]);
  const ticketTiers = useMemo(
    () => [...event.ticketTiers, ...unlockedTiers],
    [event.ticketTiers, unlockedTiers],
  );
  const [ticketAddons, setTicketAddons] = useState<BookingEventFixture['ticketAddons']>(
    event.ticketAddons ?? [],
  );
  const queryReferralCode = searchParams.get('ref');
  const referralContextKey = eventSlug;
  const storedReferralCode = usePromoterReferralContext(referralContextKey);
  const referralContextTokenValue = usePromoterReferralContextTokens(referralContextKey);
  const referralContextTokens = useMemo(
    () => JSON.parse(referralContextTokenValue) as string[],
    [referralContextTokenValue],
  );
  const [payMessage, setPayMessage] = useState<string | null>(null);
  /** The guest closed the payment window or the bank said no. */
  const [failure, setFailure] = useState<{ readonly reason: string | null } | null>(null);
  /** A payment exists that the server hasn't settled, as opposed to the quick check on arrival. */
  const [awaitingServer, setAwaitingServer] = useState(false);
  /** Paid in the window, and the server is confirming it. Only changes what the page says. */
  const [confirming, setConfirming] = useState(false);
  const [recheckCount, setRecheckCount] = useState(0);
  const [rechecking, setRechecking] = useState(false);
  const requestedReferralCode = upgradeFromEntitlementId
    ? null
    : (queryReferralCode ?? storedReferralCode);
  const referralCode = requestedReferralCode;
  const checkoutReturnPath = useMemo(() => {
    const path = pathname.startsWith('/checkout/')
      ? pathname
      : `/checkout/${encodeURIComponent(eventSlug)}`;
    const params = new URLSearchParams();
    for (const key of ['ref', 'upgradeFromEntitlementId']) {
      const value = searchParams.get(key);
      if (value) params.set(key, value);
    }
    const query = params.toString();
    return guestDestination(query ? `${path}?${query}` : path);
  }, [eventSlug, pathname, searchParams]);
  const initialTier = ticketTiers.some(
    (tier) => tier.id === requestedTier && tier.maximumQuantity > 0,
  )
    ? requestedTier
    : ticketTiers.find((tier) => tier.maximumQuantity > 0)?.id;
  const [step, setStep] = useState<CheckoutStep>(1);
  const orderRef = useRef<HTMLDivElement>(null);
  const [reviewPending, setReviewPending] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [authPromptOpen, setAuthPromptOpen] = useState(false);
  const [intentRestored, setIntentRestored] = useState(false);
  const [quantities, setQuantities] = useState<Record<string, number>>(() => {
    if (!initialTier) return {};
    // Never pre-select more than the live availability captured at render.
    const max = ticketTiers.find((tier) => tier.id === initialTier)?.maximumQuantity ?? 0;
    return max > 0 ? { [initialTier]: 1 } : {};
  });
  const [addonQuantities, setAddonQuantities] = useState<Record<string, Record<string, number>>>(
    {},
  );
  useEffect(() => {
    if (!user || intentRestored) return;
    try {
      const raw = sessionStorage.getItem('guest.checkout.intent');
      if (raw) {
        const intent = JSON.parse(raw) as {
          eventId?: unknown;
          quantities?: unknown;
          addonQuantities?: unknown;
        };
        if (
          intent.eventId === event.eventId &&
          intent.quantities &&
          typeof intent.quantities === 'object'
        ) {
          const safeQuantities: Record<string, number> = {};
          for (const tier of ticketTiers) {
            const quantity = (intent.quantities as Record<string, unknown>)[tier.id];
            if (typeof quantity === 'number' && Number.isInteger(quantity) && quantity > 0) {
              safeQuantities[tier.id] = Math.min(quantity, tier.maximumQuantity);
            }
          }
          const safeAddons: Record<string, Record<string, number>> = {};
          if (intent.addonQuantities && typeof intent.addonQuantities === 'object') {
            const rawAddons = intent.addonQuantities as Record<string, unknown>;
            for (const tier of ticketTiers) {
              const selected = rawAddons[tier.id];
              if (!selected || typeof selected !== 'object') continue;
              for (const addon of ticketAddons ?? []) {
                const quantity = (selected as Record<string, unknown>)[addon.id];
                if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity <= 0)
                  continue;
                const safeQuantity = Math.min(
                  quantity,
                  addon.maxPerEntitlement,
                  addon.availableQuantity,
                );
                if (safeQuantity > 0)
                  safeAddons[tier.id] = { ...safeAddons[tier.id], [addon.id]: safeQuantity };
              }
            }
          }
          window.setTimeout(() => {
            setQuantities(safeQuantities);
            setAddonQuantities(safeAddons);
          }, 0);
        }
        sessionStorage.removeItem('guest.checkout.intent');
      }
    } catch {
      sessionStorage.removeItem('guest.checkout.intent');
    }
    window.setTimeout(() => {
      setIntentRestored(true);
    }, 0);
  }, [user, intentRestored, event.eventId, ticketTiers, ticketAddons]);
  // The server's price for ONE selection. It is keyed by that selection, so a
  // result for different tickets can never be shown or paid against.
  const [quoteResult, setQuoteResult] = useState<{
    key: string;
    quote: CheckoutQuoteResponse | null;
  } | null>(null);
  const [requoteCount, setRequoteCount] = useState(0);
  const [appliedPromo, setAppliedPromo] = useState<string | null>(null);
  const [payState, setPayState] = useState<PayState>(() =>
    event.purchasable && event.ticketTiers.some((tier) => tier.price.amountPaise > 0)
      ? 'processing'
      : 'idle',
  );
  // One key per checkout attempt: a double-click or a retry replays the same
  // hold and payment order instead of reserving and charging twice. A new
  // selection (or a re-quote) is a new attempt, so it gets a new key.
  const attemptKey = useRef<{ forQuote: string; value: string } | null>(null);
  const [rsvpStatus, setRsvpStatus] = useState<'idle' | 'posting'>('idle');
  const [rsvpError, setRsvpError] = useState<string | null>(null);
  const [eligibilityAttestedFor, setEligibilityAttestedFor] = useState<string | null>(null);
  const [alreadyOnList, setAlreadyOnList] = useState(false);

  const failed = failure !== null;
  useEffect(() => {
    // The order and each payment message open at their top, however far down the last one was.
    if (step === 2) orderRef.current?.scrollIntoView({ block: 'start' });
  }, [step, payState, failed]);

  useEffect(() => {
    if (!accessGrantId) return;
    let cancelled = false;
    void bffClient
      .get({
        path: `/api/public/events/${encodeURIComponent(event.eventId)}/tiers`,
        headers: { 'x-ticket-access-grant-id': accessGrantId },
        schema: publicTicketTierListResponseSchema,
      })
      .then((response) => {
        if (cancelled) return;
        const mapped = response.items.map((tier) => ({
          id: tier.id,
          name: tier.name,
          description: tier.description,
          price: { amountPaise: tier.priceInPaise, currency: 'INR' as const },
          ...(tier.coverAmountPaise === undefined
            ? {}
            : { coverAmountPaise: tier.coverAmountPaise }),
          maximumQuantity:
            tier.availabilityStatus && tier.availabilityStatus !== 'available'
              ? 0
              : tier.priceInPaise === 0
                ? Math.min(1, tier.availableQuantity)
                : Math.min(
                    tier.maxPerOrder ?? MAX_CHECKOUT_TICKETS_PER_LINE,
                    MAX_CHECKOUT_TICKETS_PER_LINE,
                    tier.availableQuantity,
                  ),
          ...(tier.maxPerOrder === undefined ? {} : { maxPerOrder: tier.maxPerOrder }),
          basePrice: {
            amountPaise: tier.basePriceInPaise ?? tier.priceInPaise,
            currency: 'INR' as const,
          },
          ...(tier.pricingPhase === undefined ? {} : { pricingPhase: tier.pricingPhase }),
          ...(tier.availabilityStatus === undefined
            ? {}
            : { availabilityStatus: tier.availabilityStatus }),
          ...(tier.guestCount === undefined ? {} : { guestCount: tier.guestCount }),
          ...(tier.admissionMode === undefined ? {} : { admissionMode: tier.admissionMode }),
          ...(tier.audienceType === undefined ? {} : { audienceType: tier.audienceType }),
          ...(tier.minAge === undefined ? {} : { minAge: tier.minAge }),
          ...(tier.maxAge === undefined ? {} : { maxAge: tier.maxAge }),
        }));
        setUnlockedTiers(mapped);
        if (requestedTier && mapped.some((tier) => tier.id === requestedTier)) {
          const selected = mapped.find((tier) => tier.id === requestedTier);
          if (selected && selected.maximumQuantity > 0) {
            setQuantities({ [requestedTier]: 1 });
          }
        }
      })
      .catch(() => {
        if (!cancelled)
          setPayMessage(
            'This private ticket access has expired or been revoked. Return to the event and unlock it again.',
          );
      });
    return () => {
      cancelled = true;
    };
  }, [accessGrantId, event.eventId, requestedTier]);

  useEffect(() => {
    if (!accessGrantId) return;
    let cancelled = false;
    void bffClient
      .get({
        path: `/api/public/events/${encodeURIComponent(event.eventId)}/ticket-addons`,
        headers: { 'x-ticket-access-grant-id': accessGrantId },
        schema: publicTicketAddonListResponseSchema,
      })
      .then((response) => {
        if (!cancelled)
          setTicketAddons(
            response.items.map((addon) => ({
              id: addon.id,
              name: addon.name,
              description: addon.description,
              kind: addon.kind,
              priceInPaise: addon.priceInPaise,
              availableQuantity: addon.availableQuantity,
              maxPerEntitlement: addon.maxPerEntitlement,
            })),
          );
      })
      .catch(() => {
        if (!cancelled) setTicketAddons([]);
      });
    return () => {
      cancelled = true;
    };
  }, [accessGrantId, event.eventId]);

  const selectedTickets = useMemo(
    () =>
      ticketTiers
        .map((tier) => ({ ...tier, quantity: quantities[tier.id] ?? 0 }))
        .filter((tier) => tier.quantity > 0),
    [ticketTiers, quantities],
  );
  const subtotalPaise = selectedTickets.reduce(
    (total, tier) =>
      total +
      (tier.price.amountPaise +
        (tier.coverAmountPaise ?? 0) *
          (tier.admissionMode === 'per_person' ? (tier.guestCount ?? 1) : 1)) *
        tier.quantity +
      (ticketAddons ?? []).reduce((sum, addon) => {
        const selected = addonQuantities[tier.id]?.[addon.id] ?? 0;
        const entitlementCount =
          tier.quantity * (tier.admissionMode === 'per_person' ? (tier.guestCount ?? 1) : 1);
        return sum + addon.priceInPaise * selected * entitlementCount;
      }, 0),
    0,
  );
  const totalTickets = selectedTickets.reduce((total, tier) => total + tier.quantity, 0);
  // A ₹0 total is fulfilled as RSVP without the payment provider. Paid
  // selections proceed only when the authoritative event mapping allows it.
  const isFreeBooking =
    selectedTickets.length > 0 && subtotalPaise === 0 && !upgradeFromEntitlementId;
  // The server fulfills exactly one RSVP ticket per account per event.
  const canConfirmRsvp = isFreeBooking && totalTickets === 1 && rsvpStatus === 'idle';
  const restrictedTickets = selectedTickets.filter(
    (ticket) =>
      (ticket.audienceType !== undefined &&
        ticket.audienceType !== 'GENERAL' &&
        ticket.audienceType !== 'GROUP') ||
      ticket.minAge != null ||
      ticket.maxAge != null,
  );
  const eligibilityRequired = restrictedTickets.length > 0;
  const eligibilitySignature = restrictedTickets
    .map(
      (ticket) =>
        `${ticket.id}:${String(ticket.quantity)}:${ticket.audienceType ?? 'GENERAL'}:${String(ticket.minAge ?? '')}:${String(ticket.maxAge ?? '')}`,
    )
    .join('|');
  const eligibilityAttested = eligibilityAttestedFor === eligibilitySignature;
  const eligibilityReady = !eligibilityRequired || eligibilityAttested;

  const canPay = (event.purchasable === true || unlockedTiers.length > 0) && !isFreeBooking;
  const lines = useMemo(
    () =>
      selectedTickets.map((ticket) => ({
        tierId: ticket.id,
        quantity: ticket.quantity,
        ...(accessGrantId ? { accessGrantId } : {}),
        ...(eligibilityRequired && eligibilityAttested ? { eligibilityAttested: true } : {}),
        ...((ticketAddons ?? []).some((addon) => (addonQuantities[ticket.id]?.[addon.id] ?? 0) > 0)
          ? {
              ticketAddons: (ticketAddons ?? [])
                .map((addon) => ({
                  addonId: addon.id,
                  quantityPerEntitlement: addonQuantities[ticket.id]?.[addon.id] ?? 0,
                }))
                .filter((addon) => addon.quantityPerEntitlement > 0),
            }
          : {}),
      })),
    [
      selectedTickets,
      accessGrantId,
      eligibilityRequired,
      eligibilityAttested,
      ticketAddons,
      addonQuantities,
    ],
  );
  const lineSignature = lines
    .map(
      (line) =>
        `${line.tierId}:${String(line.quantity)}:${accessGrantId ?? ''}:${(line.ticketAddons ?? []).map((addon) => `${addon.addonId}=${String(addon.quantityPerEntitlement)}`).join('|')}`,
    )
    .join(',');

  const wantsQuote = step === 2 && canPay && lines.length > 0;
  const quoteKey = `${event.eventId}|${lineSignature}|${upgradeFromEntitlementId ?? ''}|${appliedPromo ?? ''}|${referralCode ?? ''}|${String(requoteCount)}`;
  const currentQuote = quoteResult?.key === quoteKey ? quoteResult : null;
  const quote = wantsQuote ? (currentQuote?.quote ?? null) : null;
  const quoteState: QuoteState = !wantsQuote
    ? 'idle'
    : currentQuote === null
      ? 'loading'
      : currentQuote.quote === null
        ? 'error'
        : 'ready';

  // The hold id is retained only in an httpOnly, short-lived BFF cookie. On a
  // reload, check the owner-scoped backend status before enabling another pay
  // action, then poll for a bounded period without creating a hold or attempt.
  const canRecover =
    event.purchasable === true && event.ticketTiers.some((tier) => tier.price.amountPaise > 0);
  useEffect(() => {
    if (!canRecover) return;
    let cancelled = false;
    void pollPaymentRecovery(event.eventId, (status) => {
      if (cancelled) return;
      setPayState('processing');
      setAwaitingServer(true);
      setPayMessage(
        status.status === 'pending'
          ? 'Your existing checkout is still pending. No new payment has been started.'
          : 'Your payment is still processing. We are waiting for server confirmation.',
      );
    }).then(async (status) => {
      if (cancelled) return;
      setRechecking(false);
      if (!status) {
        // Asked again after a payment: no answer is not a reason to offer another payment.
        if (recheckCount > 0) return;
        setPayState('idle');
        setPayMessage(null);
        return;
      }
      if (status.status === 'fulfilled') {
        await clearPaymentRecovery().catch(() => undefined);
        router.push(
          status.orderId ? `/confirmation/${encodeURIComponent(status.orderId)}` : '/tickets',
        );
        return;
      }
      if (status.status === 'processing' && status.orderId) {
        router.push(`/confirmation/${encodeURIComponent(status.orderId)}`);
        return;
      }
      if (status.status === 'pending' || status.status === 'processing') {
        setPayMessage('Your payment is still processing. You can safely refresh and check again.');
        return;
      }
      if (status.status === 'requires_support') {
        setPayState('requires_support');
        setPayMessage(PAYMENT_SUPPORT_MESSAGE);
        return;
      }
      await clearPaymentRecovery().catch(() => undefined);
      setPayState('idle');
      const messages = {
        cancelled: 'The previous checkout was cancelled. You can start again.',
        expired: 'The previous ticket hold expired. Review availability before trying again.',
        failed: 'The previous payment did not complete. You can try again.',
        refunded: 'The previous payment was refunded. No tickets were issued.',
      } as const;
      setPayMessage(messages[status.status]);
    });
    return () => {
      cancelled = true;
    };
  }, [canRecover, event.eventId, recheckCount, router]);

  // Price the selection on the server when the buyer reaches the payment step.
  useEffect(() => {
    if (!wantsQuote) return;
    let cancelled = false;
    fetchQuote({
      eventId: event.eventId,
      lines,
      ...(upgradeFromEntitlementId ? { upgradeFromEntitlementId } : {}),
      ...(appliedPromo ? { promoCode: appliedPromo } : {}),
      ...(referralCode ? { referralCode } : {}),
      ...(referralContextTokens.length ? { referralContextTokens } : {}),
    })
      .then((result) => {
        if (!cancelled) {
          setQuoteResult({ key: quoteKey, quote: result });
        }
      })
      .catch(() => {
        if (!cancelled) setQuoteResult({ key: quoteKey, quote: null });
      });
    return () => {
      cancelled = true;
    };
  }, [
    wantsQuote,
    quoteKey,
    event.eventId,
    lines,
    appliedPromo,
    referralCode,
    referralContextTokens,
    upgradeFromEntitlementId,
  ]);

  async function pay() {
    if (!quote || payState !== 'idle') return;
    if (attemptKey.current?.forQuote !== quoteKey) {
      attemptKey.current = { forQuote: quoteKey, value: crypto.randomUUID() };
    }
    setPayState('paying');
    setConfirming(false);
    setPayMessage(null);
    setFailure(null);
    const prefill = user ? { name: user.displayName, email: user.email } : undefined;
    const deps = {
      ...paidCheckoutDeps,
      verify: (input: Parameters<typeof paidCheckoutDeps.verify>[0]) => {
        setConfirming(true);
        return paidCheckoutDeps.verify(input);
      },
    };
    const result = await runPaidCheckout(deps, {
      eventId: event.eventId,
      eventTitle: event.title,
      lines,
      expectedTotalPaise: quote.grandTotalPaise,
      ...(quote.feePolicy ? { expectedFeePolicyVersion: quote.feePolicy.version } : {}),
      idempotencyKey: attemptKey.current.value,
      ...(prefill ? { prefill, attendee: prefill } : {}),
      promoCode: appliedPromo,
      ...(referralCode ? { referralCode } : {}),
      ...(referralContextTokens.length ? { referralContextTokens } : {}),
      ...(upgradeFromEntitlementId ? { upgradeFromEntitlementId } : {}),
    });

    switch (result.kind) {
      case 'confirmed':
        await clearPaymentRecovery().catch(() => undefined);
        router.push(`/confirmation/${encodeURIComponent(result.orderId)}`);
        return;
      case 'processing':
        setPayState('processing');
        setAwaitingServer(true);
        if (result.orderId) router.push(`/confirmation/${encodeURIComponent(result.orderId)}`);
        else if (result.ticketsReady) router.push('/tickets');
        return;
      case 'price_changed':
        setPayMessage(
          result.feePolicyChanged
            ? 'The fee policy changed. Review the refreshed quote and refund policy before paying again.'
            : `The price changed to ${formatMoney(result.grandTotalPaise)}. Review the total and pay again.`,
        );
        // A new key forces a fresh quote, and the fresh quote a fresh attempt.
        setRequoteCount((count) => count + 1);
        break;
      case 'refund_pending':
        setPayState('refund_pending');
        setPayMessage(result.message);
        if (result.orderId) router.push(`/confirmation/${encodeURIComponent(result.orderId)}`);
        return;
      case 'refunded':
        // Do not create another payment against this captured purchase.
        setPayMessage(result.message);
        await clearPaymentRecovery().catch(() => undefined);
        break;
      case 'cancelled':
        setFailure({ reason: result.reason ?? null });
        break;
      case 'requires_support':
        setPayState('requires_support');
        setPayMessage(result.message);
        return;
      case 'unavailable':
        setPayMessage('Online payments are not available right now. Please try again later.');
        break;
      case 'error':
        setPayMessage(result.message);
        break;
    }
    setPayState('idle');
  }

  async function confirmRsvp() {
    const ticket = selectedTickets[0];
    if (!ticket || totalTickets !== 1 || rsvpStatus !== 'idle') return;
    setRsvpStatus('posting');
    setRsvpError(null);
    try {
      const result = await bffClient.post({
        path: '/api/rsvp',
        body: {
          eventId: event.eventId,
          tierId: ticket.id,
          ...(eligibilityRequired && eligibilityAttested ? { eligibilityAttested: true } : {}),
          ...(accessGrantId ? { accessGrantId } : {}),
          ...(referralCode ? { referralCode } : {}),
          ...(referralContextTokens.length ? { referralContextTokens } : {}),
        },
        headers: csrfHeaders(),
        schema: rsvpResponseSchema,
      });
      router.push(`/confirmation/${encodeURIComponent(result.order.id)}`);
    } catch (error) {
      if (isApiClientError(error) && error.code === 'conflict') {
        setAlreadyOnList(true);
      } else if (!isApiClientError(error) || error.code !== 'unauthorized') {
        // Unauthorized is handled by the client's login redirect — every
        // other failure surfaces inline.
        setRsvpError('RSVP failed — please try again.');
      }
      setRsvpStatus('idle');
    }
  }

  function changeQuantity(tierId: string, change: number, maximum: number) {
    setQuantities((current) => {
      const quantity = Math.max(
        0,
        Math.min(upgradeFromEntitlementId ? 1 : maximum, (current[tierId] ?? 0) + change),
      );
      return upgradeFromEntitlementId
        ? { ...(quantity > 0 ? { [tierId]: quantity } : {}) }
        : { ...current, [tierId]: quantity };
    });
  }

  async function continueToReview() {
    if (reviewPending) return;
    setReviewError(null);
    if (!user) {
      try {
        sessionStorage.setItem(
          'guest.checkout.intent',
          JSON.stringify({ eventId: event.eventId, quantities, addonQuantities }),
        );
      } catch {
        // The auth return still works if browser storage is unavailable.
      }
      setAuthPromptOpen(true);
      return;
    }
    setReviewPending(true);
    try {
      const onboarding = await readOnboardingStatus();
      if (!onboarding.phoneVerified) {
        router.push(`/onboarding?phone=required&next=${encodeURIComponent(checkoutReturnPath)}`);
        return;
      }
    } catch {
      setReviewError('We could not confirm your phone verification. Please try again.');
      return;
    } finally {
      setReviewPending(false);
    }
    // Price a failed selection again instead of showing its old error.
    setQuoteResult((current) => (current?.quote === null ? null : current));
    setStep(2);
  }

  function backToTickets() {
    setStep(1);
  }

  if (step === 1) {
    return (
      <>
        <TicketStep
          event={event}
          tiers={ticketTiers}
          quantities={quantities}
          addons={ticketAddons ?? []}
          addonQuantities={addonQuantities}
          totalPaise={subtotalPaise}
          pending={reviewPending}
          error={reviewError}
          upgrading={upgradeFromEntitlementId !== undefined}
          standalone={onClose === undefined}
          onBack={onClose}
          onChange={changeQuantity}
          onAddonChange={(tierId, addonId, quantity) => {
            setAddonQuantities((current) => ({
              ...current,
              [tierId]: { ...current[tierId], [addonId]: Math.max(0, quantity) },
            }));
          }}
          onContinue={() => {
            void continueToReview();
          }}
        />
        <CheckoutAuthDialog
          open={authPromptOpen}
          onClose={() => {
            setAuthPromptOpen(false);
          }}
          next={checkoutReturnPath}
        />
      </>
    );
  }

  const standalone = onClose === undefined;
  const firstTicket = selectedTickets[0];
  const what =
    selectedTickets.length === 1 && firstTicket
      ? `${String(firstTicket.quantity)} ${firstTicket.name}`
      : `${String(totalTickets)} tickets`;
  const ticket = { event, standalone, what };
  let screen: ReactNode;
  if (payState === 'requires_support') {
    screen = <PaymentNeedsHelp {...ticket} />;
  } else if (payState === 'refund_pending') {
    screen = <PaymentRefundPending {...ticket} message={payMessage} />;
  } else if (payState === 'processing' && awaitingServer) {
    screen = (
      <PaymentChecking
        {...ticket}
        checking={rechecking}
        checked={recheckCount > 0}
        onCheck={
          canRecover
            ? () => {
                setRechecking(true);
                setRecheckCount((count) => count + 1);
              }
            : undefined
        }
      />
    );
  } else if (failure && quote) {
    screen = (
      <PaymentFailed
        {...ticket}
        reason={failure.reason}
        total={formatMoney(quote.grandTotalPaise)}
        onRetry={() => {
          void pay();
        }}
        onBack={() => {
          setFailure(null);
        }}
      />
    );
  } else {
    screen = (
      <OrderStep
        event={event}
        standalone={standalone}
        upgrading={upgradeFromEntitlementId !== undefined}
        lines={selectedTickets.map((selected) => {
          const quoted = quote?.lines.find((line) => line.tierId === selected.id);
          return {
            id: selected.id,
            name: selected.name,
            quantity: selected.quantity,
            amountPaise: quoted?.subtotalPaise ?? null,
            note: quoted
              ? lineNote(
                  quoted,
                  (ticketAddons ?? []).flatMap((addon) => {
                    const each = addonQuantities[selected.id]?.[addon.id] ?? 0;
                    return each > 0
                      ? [each > 1 ? `${String(each)} ${addon.name}` : addon.name]
                      : [];
                  }),
                )
              : undefined,
          };
        })}
        what={what}
        quote={quote}
        free={isFreeBooking}
        open={canPay}
        paying={payState === 'paying'}
        confirming={confirming}
        buttonLabel={
          isFreeBooking
            ? rsvpStatus === 'posting'
              ? 'Saving your spot…'
              : 'Count me in'
            : quote
              ? 'Pay'
              : 'Pay securely'
        }
        buttonDisabled={
          !eligibilityReady ||
          (isFreeBooking ? !canConfirmRsvp : quoteState !== 'ready' || payState !== 'idle')
        }
        notice={
          payState === 'processing'
            ? 'Checking for an earlier payment…'
            : quoteState === 'loading'
              ? 'Getting your total…'
              : null
        }
        problem={
          isFreeBooking
            ? totalTickets === 1
              ? rsvpError
              : 'A free night takes one ticket per person. Go back and pick one.'
            : quoteState === 'error' && !appliedPromo
              ? 'We could not price your order. Go back and try again.'
              : payMessage
        }
        alreadyBooked={alreadyOnList}
        promo={
          isFreeBooking || upgradeFromEntitlementId
            ? null
            : {
                applied: appliedPromo,
                rejected:
                  appliedPromo !== null &&
                  (quoteState === 'error' || (quoteState === 'ready' && !quote?.appliedPromoCode)),
                onApply: (code) => {
                  setAppliedPromo(code);
                  setRequoteCount((count) => count + 1);
                },
              }
        }
        restricted={restrictedTickets}
        attested={eligibilityAttested}
        onAttest={(yes) => {
          setEligibilityAttestedFor(yes ? eligibilitySignature : null);
        }}
        onBack={backToTickets}
        backDisabled={payState !== 'idle'}
        onPay={() => {
          void (isFreeBooking ? confirmRsvp() : pay());
        }}
      />
    );
  }
  return <div ref={orderRef}>{screen}</div>;
}

/** What the line's price is made of: an early price, the cover charge and any extras. */
function lineNote(
  line: CheckoutQuoteResponse['lines'][number],
  extras: readonly string[],
): string | undefined {
  const cover = line.coverSubtotalPaise ?? 0;
  const early =
    line.pricingPhaseName &&
    line.baseAdmissionUnitPricePaise !== undefined &&
    line.admissionUnitPricePaise !== undefined &&
    line.baseAdmissionUnitPricePaise > line.admissionUnitPricePaise
      ? `${line.pricingPhaseName}: ${formatMoney(line.admissionUnitPricePaise)} each, usually ${formatMoney(line.baseAdmissionUnitPricePaise)}`
      : '';
  const covers = cover > 0 ? `Includes ${formatMoney(cover)} cover` : '';
  const added =
    extras.length > 0
      ? `With ${extras.join(', ')}${line.addOnSubtotalPaise ? ` (${formatMoney(line.addOnSubtotalPaise)})` : ''}`
      : '';
  return [early, covers, added].filter(Boolean).join('. ') || undefined;
}

function CheckoutAuthDialog({
  open,
  onClose,
  next,
}: {
  open: boolean;
  onClose: () => void;
  next: string;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      if (typeof dialog.showModal === 'function') dialog.showModal();
      else dialog.setAttribute('open', '');
    }
    if (!open && dialog.open) {
      if (typeof dialog.close === 'function') dialog.close();
      else dialog.removeAttribute('open');
    }
  }, [open]);
  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="checkout-auth-title"
      onCancel={onClose}
      onClose={onClose}
      className={styles['login']}
    >
      <div className={styles['loginHead']}>
        <h2 id="checkout-auth-title">Log in to continue</h2>
        <button type="button" aria-label="Close" onClick={onClose}>
          <EventIcon name="close" />
        </button>
      </div>
      <p className={styles['loginText']}>
        We’ll keep the tickets you picked and check they’re still free when you’re back.
      </p>
      <GoogleButton next={next} />
      <AppleButton next={next} />
      <button
        type="button"
        onClick={() => {
          captureGuestReturnFragment(next);
          router.push(`/login?next=${encodeURIComponent(next)}`);
        }}
        className={styles['email']}
      >
        Continue with Email
      </button>
    </dialog>
  );
}
