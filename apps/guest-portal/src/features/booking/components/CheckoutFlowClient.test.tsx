import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiClientError } from '@c1rcle/api-client';

import { readOnboardingStatus } from '@/features/onboarding/client';
import { bffClient } from '@/lib/bff/bff-client';

import { CheckoutView } from './CheckoutView';

import type { PaidCheckoutDeps } from '../payment/paid-checkout';
import type { BookingEventFixture } from '../types/booking.types';

const mocks = vi.hoisted(() => {
  const push = vi.fn();
  return {
    push,
    // Set before each test.
    user: null as { displayName: string; email: string } | null,
    router: { push },
    fetchQuote: vi.fn<(...args: unknown[]) => Promise<unknown>>(),
    pollPaymentRecovery: vi.fn<(...args: unknown[]) => Promise<unknown>>(),
    clearPaymentRecovery: vi.fn<() => Promise<void>>(),
    searchParams: '',
    deps: {} as PaidCheckoutDeps,
  };
});

vi.mock('@c1rcle/auth', () => ({
  useSession: () => ({ user: mocks.user }),
}));

vi.mock('@/features/onboarding/client', () => ({
  readOnboardingStatus: vi.fn().mockResolvedValue({ phoneVerified: true }),
}));

vi.mock('next/navigation', () => ({
  useRouter: () => mocks.router,
  usePathname: () => '/checkout/sky-night',
  useSearchParams: () => new URLSearchParams(mocks.searchParams),
}));

vi.mock('@/lib/bff/bff-client', () => ({ bffClient: { post: vi.fn(), get: vi.fn() } }));

vi.mock('../payment/checkout-api', () => ({
  fetchQuote: (...args: unknown[]) => mocks.fetchQuote(...args),
  pollPaymentRecovery: (...args: unknown[]) => mocks.pollPaymentRecovery(...args),
  clearPaymentRecovery: () => mocks.clearPaymentRecovery(),
  get paidCheckoutDeps() {
    return mocks.deps;
  },
}));

const quote = (grandTotalPaise = 118_000) => ({
  lines: [],
  subtotalPaise: 100_000,
  discountPaise: 0,
  discountedSubtotalPaise: 100_000,
  platformFeePaise: 10_000,
  paymentFeePaise: 2_000,
  gstPaise: 6_000,
  grandTotalPaise,
  appliedPromoCode: null,
  currency: 'INR',
});

const TEST_FEE_POLICY = {
  version: 'synthetic-quote-policy-one',
  label: 'Synthetic quote policy',
  payer: 'guest',
  environment: 'test',
  platformFeeBasisPoints: 500,
  paymentFeeBasisPoints: 250,
  feeTaxBasisPoints: 1800,
  guestRefund: 'admission_only',
  organizerRefund: 'full_paid',
} as const;

const LIVE_EVENT: BookingEventFixture = {
  id: 'sky-night',
  eventId: 'evt_1',
  title: 'Sky Night',
  category: 'Music',
  image: 'https://example.com/poster.jpg',
  accentTone: 'purple',
  startsAt: '2026-09-18T19:30:00.000Z',
  venue: 'Skyline Social',
  address: 'Pune',
  city: 'Pune',
  doorNote: 'Entry rules are set by the host.',
  purchasable: true,
  ticketTiers: [
    {
      id: 'tier_1',
      name: 'General',
      description: 'Entry',
      price: { amountPaise: 100_000, currency: 'INR' },
      maximumQuantity: 4,
    },
  ],
};

const RSVP_EVENT: BookingEventFixture = {
  ...LIVE_EVENT,
  ticketTiers: [
    {
      id: 'tier_rsvp_1',
      name: 'RSVP Entry',
      description: 'Free entry',
      price: { amountPaise: 0, currency: 'INR' },
      maximumQuantity: 1,
    },
  ],
};

function deps(overrides: Partial<PaidCheckoutDeps> = {}): PaidCheckoutDeps {
  return {
    createHold: vi.fn().mockResolvedValue({
      holdId: 'hold_1',
      expiresAt: '2026-10-11T18:00:00.000Z',
      status: 'active',
      convertedOrderId: null,
      pricing: quote(),
    }),
    createAttempt: vi
      .fn()
      .mockResolvedValue({ paymentIntentId: 'order_1', amountPaise: 118_000, keyId: 'rzp_test_x' }),
    openCheckout: vi
      .fn()
      .mockResolvedValue({ kind: 'paid', paymentId: 'pay_1', orderId: 'order_1', signature: 's' }),
    verify: vi.fn().mockResolvedValue({ order: { id: 'ord_9', status: 'paid' }, entitlements: [] }),
    waitForTickets: vi.fn().mockResolvedValue(false),
    ...overrides,
  };
}

async function toPaymentStep(event: BookingEventFixture = LIVE_EVENT, heading = 'Checkout') {
  render(<CheckoutView event={event} initialTierId="tier_1" />);
  fireEvent.click(screen.getByRole('button', { name: /^Checkout/ }));
  await screen.findByRole('heading', { name: heading });
  expect(screen.queryByLabelText('Full Name')).not.toBeInTheDocument();
}

beforeEach(() => {
  mocks.user = { displayName: 'A Buyer', email: 'b@example.com' };
  vi.mocked(readOnboardingStatus).mockResolvedValue({
    displayName: 'A Buyer',
    phoneVerified: true,
    maskedPhone: null,
    complete: true,
  });
  mocks.push.mockReset();
  mocks.fetchQuote.mockReset().mockResolvedValue(quote());
  mocks.pollPaymentRecovery.mockReset().mockResolvedValue(null);
  mocks.clearPaymentRecovery.mockReset().mockResolvedValue(undefined);
  mocks.searchParams = '';
  window.location.hash = '';
  window.sessionStorage.clear();
  mocks.deps = deps();
});

describe('checkout authentication entry', () => {
  it('shows Google and email authentication before advancing when logged out', async () => {
    mocks.user = null;
    render(<CheckoutView event={LIVE_EVENT} initialTierId="tier_1" />);

    fireEvent.click(screen.getByRole('button', { name: /^Checkout/ }));

    expect(await screen.findByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continue with Google' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Continue with Email' })).toBeInTheDocument();
    expect(screen.getByText(/keep the tickets you picked/i)).toBeInTheDocument();
  });

  it('restores the saved ticket quantity from the current event selection', async () => {
    window.sessionStorage.setItem(
      'guest.checkout.intent',
      JSON.stringify({ eventId: 'evt_1', quantities: { tier_1: 2 }, addonQuantities: {} }),
    );
    render(<CheckoutView event={LIVE_EVENT} initialTierId="tier_1" />);

    expect(await screen.findByText(/2 tickets/)).toBeInTheDocument();
    expect(window.sessionStorage.getItem('guest.checkout.intent')).toBeNull();
  });

  it('says why Review order could not continue, and lets the guest try again', async () => {
    vi.mocked(readOnboardingStatus).mockRejectedValueOnce(new Error('offline'));
    render(<CheckoutView event={LIVE_EVENT} initialTierId="tier_1" />);

    fireEvent.click(screen.getByRole('button', { name: /^Checkout/ }));
    expect(screen.getByRole('button', { name: /^Checking…/ })).toBeDisabled();
    expect(await screen.findByText(/could not confirm your phone verification/i)).toBeVisible();

    fireEvent.click(screen.getByRole('button', { name: /^Checkout/ }));
    expect(await screen.findByRole('heading', { name: 'Checkout' })).toBeInTheDocument();
  });

  it('requires phone verification before opening the order review', async () => {
    vi.mocked(readOnboardingStatus).mockResolvedValue({
      displayName: 'A Buyer',
      phoneVerified: false,
      maskedPhone: null,
      complete: false,
    });
    render(<CheckoutView event={LIVE_EVENT} initialTierId="tier_1" />);

    fireEvent.click(screen.getByRole('button', { name: /^Checkout/ }));

    await waitFor(() => {
      expect(mocks.push).toHaveBeenCalledWith(
        '/onboarding?phone=required&next=%2Fcheckout%2Fsky-night',
      );
    });
    expect(mocks.fetchQuote).not.toHaveBeenCalled();
  });
});

describe('authenticated RSVP submission', () => {
  beforeEach(() => {
    vi.mocked(bffClient.post).mockReset();
  });

  it('posts a verified Guest RSVP and opens the confirmation', async () => {
    vi.mocked(bffClient.post).mockResolvedValue({ order: { id: 'RSVP-abc123' } });
    render(<CheckoutView event={RSVP_EVENT} />);

    fireEvent.click(screen.getByRole('button', { name: /^Checkout/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'Count me in Free' }));

    await waitFor(() => {
      expect(bffClient.post).toHaveBeenCalledWith(
        expect.objectContaining({
          path: '/api/rsvp',
          body: { eventId: 'evt_1', tierId: 'tier_rsvp_1' },
        }),
      );
      expect(mocks.push).toHaveBeenCalledWith('/confirmation/RSVP-abc123');
    });
  });

  it('forwards the CSRF cookie when confirming an RSVP', async () => {
    document.cookie = 'guest.c1rcle.csrf=test-csrf-token-123; path=/';
    vi.mocked(bffClient.post).mockResolvedValue({ order: { id: 'RSVP-csrf-test' } });
    render(<CheckoutView event={RSVP_EVENT} />);

    fireEvent.click(screen.getByRole('button', { name: /^Checkout/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'Count me in Free' }));

    await waitFor(() => {
      expect(bffClient.post).toHaveBeenCalledWith(
        expect.objectContaining({
          path: '/api/rsvp',
          headers: { 'x-csrf-token': 'test-csrf-token-123' },
        }),
      );
    });
    document.cookie = 'guest.c1rcle.csrf=; path=/; max-age=0';
  });

  it('shows an already-on-the-list state for duplicate RSVPs', async () => {
    vi.mocked(bffClient.post).mockRejectedValue(
      new ApiClientError({
        code: 'conflict',
        message: 'duplicate RSVP',
        status: 409,
        requestId: 'test-request' as never,
        fieldErrors: {},
      }),
    );
    render(<CheckoutView event={RSVP_EVENT} />);

    fireEvent.click(screen.getByRole('button', { name: /^Checkout/ }));
    fireEvent.click(await screen.findByRole('button', { name: 'Count me in Free' }));

    expect(await screen.findByText(/already on the list/)).toBeInTheDocument();
    expect(mocks.push).not.toHaveBeenCalled();
  });
});

describe('paid checkout step', () => {
  it('uses existing artwork fallback for a valid event without a poster', () => {
    const { container } = render(
      <CheckoutView event={{ ...LIVE_EVENT, image: '' }} initialTierId="tier_1" />,
    );
    expect(
      screen.queryByRole('img', { name: `${LIVE_EVENT.title} event poster` }),
    ).not.toBeInTheDocument();
    for (const image of container.querySelectorAll('img'))
      expect(image.getAttribute('src')).toBeTruthy();
  });

  it('refuses a direct waitlist checkout URL without reading or consuming its reservation', () => {
    mocks.searchParams = 'waitlist=1&tier=tier_1';
    window.sessionStorage.setItem('c1rcle.waitlist.accepted-entry-id', 'legacy-offer');
    vi.mocked(bffClient.get).mockClear();
    render(<CheckoutView event={LIVE_EVENT} initialTierId="tier_1" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Waitlist checkout is unavailable');
    expect(screen.queryByRole('button', { name: /^Checkout/ })).not.toBeInTheDocument();
    expect(bffClient.get).not.toHaveBeenCalled();
    expect(mocks.fetchQuote).not.toHaveBeenCalled();
    expect(mocks.pollPaymentRecovery).not.toHaveBeenCalled();
    expect(mocks.deps.createHold).not.toHaveBeenCalled();
    expect(mocks.deps.createAttempt).not.toHaveBeenCalled();
  });

  it('removes a failed checkout poster without losing ticket selection', () => {
    const { container } = render(<CheckoutView event={LIVE_EVENT} />);
    const posters = () => container.querySelectorAll('section img');
    expect(posters().length).toBeGreaterThan(0);
    posters().forEach((poster) => fireEvent.error(poster));
    expect(posters()).toHaveLength(0);
    expect(screen.getByRole('button', { name: 'Checkout ₹1,000' })).toBeInTheDocument();
  });

  it('does not let a paid tier quantity exceed its per-order limit', () => {
    render(<CheckoutView event={LIVE_EVENT} />);
    const increase = screen.getByRole('button', { name: 'Add one General' });

    for (let press = 0; press < 6; press += 1) fireEvent.click(increase);

    expect(screen.getByRole('button', { name: 'Checkout ₹4,000' })).toBeInTheDocument();
    expect(increase).toHaveAttribute('aria-disabled', 'true');
  });

  it('empties the last ticket, moves the keyboard to Add and takes the button away', () => {
    render(<CheckoutView event={LIVE_EVENT} />);
    fireEvent.click(screen.getByRole('button', { name: 'Remove one General' }));
    expect(screen.getByRole('button', { name: 'Add one General' })).toHaveFocus();
    expect(screen.getByText('Add a ticket to continue')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Checkout/ })).not.toBeInTheDocument();
  });

  it('shows a sold-out ticket without a way to add it', () => {
    const [tier] = LIVE_EVENT.ticketTiers;
    render(
      <CheckoutView
        event={{
          ...LIVE_EVENT,
          ticketTiers: [
            ...LIVE_EVENT.ticketTiers,
            { ...tier!, id: 'gone', name: 'VIP', maximumQuantity: 0 },
          ],
        }}
      />,
    );
    expect(screen.getByRole('group', { name: 'VIP' })).toHaveTextContent('sold out');
    expect(screen.queryByRole('button', { name: 'Add one VIP' })).not.toBeInTheDocument();
  });

  it('keeps the chosen tickets when going back from the order', async () => {
    render(<CheckoutView event={LIVE_EVENT} />);
    fireEvent.click(screen.getByRole('button', { name: 'Add one General' }));
    fireEvent.click(screen.getByRole('button', { name: 'Checkout ₹2,000' }));
    await screen.findByRole('heading', { name: 'Checkout' });
    fireEvent.click(screen.getByRole('button', { name: /Back to tickets/ }));
    expect(screen.getByRole('button', { name: 'Checkout ₹2,000' })).toBeInTheDocument();
  });

  it('caps an unlocked free tier at one RSVP', async () => {
    window.location.hash = '#accessGrantId=grant_test';
    mocks.searchParams = 'tier=private_free';
    vi.mocked(bffClient.get).mockResolvedValue({
      items: [
        {
          id: 'private_free',
          eventId: 'evt_1',
          name: 'Private free',
          description: '',
          priceInPaise: 0,
          currency: 'INR',
          availableQuantity: 20,
        },
      ],
    });
    render(<CheckoutView event={{ ...LIVE_EVENT, ticketTiers: [] }} />);
    expect(
      await screen.findByRole('button', { name: 'Remove one Private free' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add one Private free' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  });
  it('quotes and holds server-catalog add-ons as per-entitlement selections', async () => {
    mocks.fetchQuote.mockResolvedValueOnce(quote(148_000));
    mocks.deps = deps({
      createHold: vi.fn().mockResolvedValue({
        holdId: 'hold_addon',
        expiresAt: '2026-10-11T18:00:00.000Z',
        status: 'active',
        convertedOrderId: null,
        pricing: quote(148_000),
      }),
    });
    render(
      <CheckoutView
        event={{
          ...LIVE_EVENT,
          ticketAddons: [
            {
              id: 'addon_parking',
              name: 'Parking pass',
              description: 'One vehicle',
              kind: 'parking',
              priceInPaise: 30_000,
              availableQuantity: 8,
              maxPerEntitlement: 1,
            },
          ],
        }}
        initialTierId="tier_1"
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Add one Parking pass for General' }));
    fireEvent.click(screen.getByRole('button', { name: /^Checkout/ }));
    await waitFor(() => {
      expect(mocks.fetchQuote).toHaveBeenCalledTimes(1);
    });
    expect(mocks.fetchQuote).toHaveBeenCalledWith(
      expect.objectContaining({
        lines: [
          expect.objectContaining({
            tierId: 'tier_1',
            ticketAddons: [{ addonId: 'addon_parking', quantityPerEntitlement: 1 }],
          }),
        ],
      }),
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Pay ₹1,480' }));
    await waitFor(() => {
      expect(mocks.deps.createHold).toHaveBeenCalledWith(
        expect.objectContaining({
          lines: [
            expect.objectContaining({
              ticketAddons: [{ addonId: 'addon_parking', quantityPerEntitlement: 1 }],
            }),
          ],
        }),
      );
    });
  });

  it('explains the independent passes for a per-person group ticket', () => {
    render(
      <CheckoutView
        event={{
          ...LIVE_EVENT,
          ticketTiers: [
            {
              ...LIVE_EVENT.ticketTiers[0]!,
              guestCount: 3,
              admissionMode: 'per_person',
            },
          ],
        }}
        initialTierId="tier_1"
      />,
    );

    expect(screen.getByText(/Group of 3\. Everyone gets their own pass\./)).toBeInTheDocument();
  });

  it('keeps referral submission opaque while checkout continues', async () => {
    mocks.searchParams = 'ref=REVOKED-CODE';
    await toPaymentStep();

    await waitFor(() => {
      expect(mocks.fetchQuote).toHaveBeenCalledTimes(1);
    });
    expect(mocks.fetchQuote).toHaveBeenCalledWith(
      expect.objectContaining({ referralCode: 'REVOKED-CODE' }),
    );
    expect(screen.queryByText(/promoter link is no longer available/i)).not.toBeInTheDocument();
  });

  it('recovers a fulfilled payment after refresh without creating a new hold or attempt', async () => {
    mocks.pollPaymentRecovery.mockImplementation((_eventId, onStatus) => {
      const status = {
        holdId: 'hold_1',
        eventId: 'evt_1',
        status: 'fulfilled',
        orderId: 'ord_recovered',
        expiresAt: '2026-10-15T20:00:00.000Z',
        updatedAt: '2026-10-15T19:59:00.000Z',
      };
      (onStatus as (value: typeof status) => void)(status);
      return Promise.resolve(status);
    });

    render(<CheckoutView event={LIVE_EVENT} initialTierId="tier_1" />);

    await waitFor(() => {
      expect(mocks.push).toHaveBeenCalledWith('/confirmation/ord_recovered');
    });
    expect(mocks.deps.createHold).not.toHaveBeenCalled();
    expect(mocks.deps.createAttempt).not.toHaveBeenCalled();
    expect(mocks.clearPaymentRecovery).toHaveBeenCalledTimes(1);
  });

  it('preserves an uncertain recovered creation and never enables or creates a replacement payment', async () => {
    mocks.pollPaymentRecovery.mockImplementation((_eventId, onStatus) => {
      const status = {
        holdId: 'hold_uncertain',
        eventId: 'evt_1',
        status: 'requires_support',
        orderId: null,
        expiresAt: '2026-11-04T00:00:00Z',
        updatedAt: '2026-11-04T00:00:00Z',
      };
      (onStatus as (value: typeof status) => void)(status);
      return Promise.resolve(status);
    });
    await toPaymentStep(LIVE_EVENT, 'We need to look at this payment');
    expect(screen.getByRole('link', { name: 'Contact support' })).toHaveAttribute('href', '/help');
    expect(screen.queryByRole('button', { name: /^(Pay|Try again)/ })).not.toBeInTheDocument();
    expect(mocks.clearPaymentRecovery).not.toHaveBeenCalled();
    expect(mocks.deps.createHold).not.toHaveBeenCalled();
    expect(mocks.deps.createAttempt).not.toHaveBeenCalled();
    expect(mocks.deps.openCheckout).not.toHaveBeenCalled();
  });

  it('blocks replacement creation immediately when the server marks the initial attempt requires_support', async () => {
    mocks.deps = deps({
      createAttempt: vi.fn().mockRejectedValue({
        status: 400,
        code: 'invalid_operation',
        message: 'Payment creation requires_support; provider identity is unresolved',
      }),
    });
    await toPaymentStep();
    fireEvent.click(await screen.findByRole('button', { name: 'Pay ₹1,180' }));
    await screen.findByRole('heading', { name: 'We need to look at this payment' });
    expect(screen.queryByRole('button', { name: /^(Pay|Try again)/ })).not.toBeInTheDocument();
    expect(mocks.deps.createHold).toHaveBeenCalledTimes(1);
    expect(mocks.deps.createAttempt).toHaveBeenCalledTimes(1);
    expect(mocks.deps.openCheckout).not.toHaveBeenCalled();
    expect(mocks.clearPaymentRecovery).not.toHaveBeenCalled();
  });

  it('keeps a timed-out recovered payment in a safe processing state', async () => {
    mocks.pollPaymentRecovery.mockImplementation((_eventId, onStatus) => {
      const status = {
        holdId: 'hold_1',
        eventId: 'evt_1',
        status: 'processing',
        orderId: null,
        expiresAt: '2026-10-15T20:00:00.000Z',
        updatedAt: '2026-10-15T19:59:00.000Z',
      };
      (onStatus as (value: typeof status) => void)(status);
      return Promise.resolve(status);
    });

    await toPaymentStep(LIVE_EVENT, 'Still checking your payment');
    expect(screen.getByText(/Please don’t pay again/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^(Pay|Try again)/ })).not.toBeInTheDocument();

    // Asking again reads the same payment. No answer must not bring the pay button back.
    mocks.pollPaymentRecovery.mockResolvedValue(null);
    fireEvent.click(screen.getByRole('button', { name: 'Check again' }));
    expect(await screen.findByText('No answer yet. Try again in a minute.')).toBeInTheDocument();
    expect(mocks.pollPaymentRecovery).toHaveBeenCalledTimes(2);
    expect(screen.queryByRole('button', { name: /^(Pay|Try again)/ })).not.toBeInTheDocument();
    expect(mocks.deps.createHold).not.toHaveBeenCalled();
    expect(mocks.deps.createAttempt).not.toHaveBeenCalled();
  });

  it('prices the selection on the server and shows its fees and GST, not an estimate', async () => {
    await toPaymentStep();

    expect(await screen.findByRole('button', { name: 'Pay ₹1,180' })).toBeEnabled();
    expect(mocks.fetchQuote).toHaveBeenCalledWith({
      eventId: 'evt_1',
      lines: [{ tierId: 'tier_1', quantity: 1 }],
    });
    fireEvent.click(screen.getByRole('button', { name: 'Fees and GST ₹180' }));
    expect(screen.getByText('GST on fees').parentElement).toHaveTextContent('₹60');
    expect(screen.queryByText('Fees (estimate)')).not.toBeInTheDocument();
  });

  it('shows the authoritative active phase and base price on Review Order', async () => {
    mocks.fetchQuote.mockResolvedValue({
      ...quote(),
      lines: [
        {
          tierId: 'tier_1',
          tierName: 'General',
          quantity: 1,
          unitPricePaise: 65_000,
          admissionUnitPricePaise: 65_000,
          baseAdmissionUnitPricePaise: 80_000,
          pricingPhaseName: 'Early Bird',
          subtotalPaise: 65_000,
          admissionSubtotalPaise: 65_000,
        },
      ],
    });
    await toPaymentStep();

    expect(await screen.findByText(/Early Bird: ₹650 each, usually ₹800/)).toBeInTheDocument();
  });

  it('flags an event with no supplied refund policy before payment', async () => {
    await toPaymentStep();
    expect(screen.getByRole('region', { name: 'Refunds' })).toHaveTextContent(
      'hasn’t shared a refund policy',
    );
  });

  it('shows the stored refund cutoff before payment', async () => {
    render(
      <CheckoutView
        event={{
          ...LIVE_EVENT,
          refundPolicy: { kind: 'until_cutoff', cutoffAt: '2026-11-30T10:30:00.000Z' },
        }}
        initialTierId="tier_1"
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /^Checkout/ }));
    expect(await screen.findByRole('region', { name: 'Refunds' })).toHaveTextContent(
      'You can ask until 4 PM, Mon, 30 Nov',
    );
  });

  it('requires the Couple ticket acknowledgment with its one-male, one-female semantics', async () => {
    render(
      <CheckoutView
        event={{
          ...LIVE_EVENT,
          ticketTiers: [
            {
              ...LIVE_EVENT.ticketTiers[0]!,
              id: 'couple',
              name: 'Couple Entry',
              audienceType: 'COUPLE',
              admissionMode: 'bundle',
              guestCount: 2,
            },
          ],
        }}
        initialTierId="couple"
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /^Checkout/ }));

    const acknowledgement = await screen.findByLabelText('I confirm everyone coming fits this');
    expect(
      screen.getByText('Couple Entry: one man and one woman on each ticket'),
    ).toBeInTheDocument();
    expect(acknowledgement).not.toBeChecked();
    expect(screen.getByRole('button', { name: /^Pay/ })).toBeDisabled();
    fireEvent.click(acknowledgement);
    expect(screen.getByRole('button', { name: 'Pay ₹1,180' })).toBeEnabled();
  });

  it('quotes and holds one target admission against the wallet source entitlement', async () => {
    mocks.searchParams = '?upgradeFromEntitlementId=ent_source&ref=IGNORED-UPGRADE-REFERRAL';
    await toPaymentStep();

    expect(await screen.findByRole('button', { name: 'Pay ₹1,180' })).toBeEnabled();
    expect(mocks.fetchQuote).toHaveBeenCalledWith({
      eventId: 'evt_1',
      lines: [{ tierId: 'tier_1', quantity: 1 }],
      upgradeFromEntitlementId: 'ent_source',
    });
    expect(
      screen.getByText(/current ticket stays valid unless payment succeeds/i),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText('Promo code')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Pay ₹1,180' }));
    await waitFor(() => {
      expect(mocks.deps.createHold).toHaveBeenCalledWith(
        expect.objectContaining({ upgradeFromEntitlementId: 'ent_source' }),
      );
    });
  });

  it('re-prices with an entered promo and shows authoritative application', async () => {
    mocks.fetchQuote.mockResolvedValueOnce(quote()).mockResolvedValueOnce({
      ...quote(100_000),
      discountPaise: 18_000,
      appliedPromoCode: 'NIGHT',
    });
    await toPaymentStep();

    await screen.findByRole('button', { name: 'Pay ₹1,180' });
    fireEvent.change(screen.getByLabelText('Promo code'), { target: { value: 'NIGHT' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

    expect(await screen.findByRole('button', { name: 'Remove code NIGHT' })).toBeInTheDocument();
    expect(screen.getByText('₹180 off')).toBeInTheDocument();
    expect(mocks.fetchQuote).toHaveBeenLastCalledWith({
      eventId: 'evt_1',
      lines: [{ tierId: 'tier_1', quantity: 1 }],
      promoCode: 'NIGHT',
    });
  });

  it('explains that a failed promo quote must be removed or corrected before payment', async () => {
    mocks.fetchQuote
      .mockResolvedValueOnce(quote())
      .mockRejectedValueOnce(new Error('invalid promo'));
    await toPaymentStep();

    await screen.findByRole('button', { name: 'Pay ₹1,180' });
    fireEvent.change(screen.getByLabelText('Promo code'), { target: { value: 'NOT-VALID' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply' }));

    expect(await screen.findByText(/We couldn’t use that code/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pay securely' })).toBeDisabled();
    expect(mocks.deps.createHold).not.toHaveBeenCalled();
    expect(mocks.deps.createAttempt).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Go on without it' }));
    expect(await screen.findByRole('button', { name: 'Pay ₹1,180' })).toBeEnabled();
    expect(mocks.fetchQuote).toHaveBeenLastCalledWith({
      eventId: 'evt_1',
      lines: [{ tierId: 'tier_1', quantity: 1 }],
    });
  });

  it('keeps Pay disabled until the quote arrives', async () => {
    mocks.fetchQuote.mockReturnValue(new Promise(() => undefined));
    await toPaymentStep();

    expect(screen.getByRole('button', { name: 'Pay securely' })).toBeDisabled();
    expect(screen.getByText('Getting your total…')).toBeInTheDocument();
    expect(screen.queryByText('₹1,050')).not.toBeInTheDocument();
    expect(screen.queryByText('Fees (estimate)')).not.toBeInTheDocument();
  });

  it('pays through the widget and goes to the real confirmation for the verified order', async () => {
    await toPaymentStep();

    fireEvent.click(await screen.findByRole('button', { name: 'Pay ₹1,180' }));

    await waitFor(() => {
      expect(mocks.push).toHaveBeenCalledWith('/confirmation/ord_9');
    });
    expect(mocks.deps.openCheckout).toHaveBeenCalledWith(
      expect.objectContaining({
        keyId: 'rzp_test_x',
        orderId: 'order_1',
        amountPaise: 118_000,
        prefill: { name: 'A Buyer', email: 'b@example.com' },
      }),
    );
    expect(mocks.deps.createHold).toHaveBeenCalledWith(
      expect.objectContaining({
        attendee: { name: 'A Buyer', email: 'b@example.com' },
      }),
    );
  });

  it('prefers an explicit Promoter code over the earlier session link for quote and hold', async () => {
    mocks.searchParams = '?ref=EXPLICIT';
    window.sessionStorage.setItem(
      'c1rcle-promoter-referral-context',
      JSON.stringify({ eventSlug: LIVE_EVENT.eventId, code: 'EARLIER', capturedAt: Date.now() }),
    );

    await toPaymentStep();

    await screen.findByRole('button', { name: 'Pay ₹1,180' });
    expect(mocks.fetchQuote).toHaveBeenCalledWith(
      expect.objectContaining({ eventId: LIVE_EVENT.eventId, referralCode: 'EXPLICIT' }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Pay ₹1,180' }));
    await waitFor(() => {
      expect(mocks.deps.createHold).toHaveBeenCalledWith(
        expect.objectContaining({ referralCode: 'EXPLICIT' }),
      );
    });
  });

  it('uses one idempotency key per attempt, so retrying replays the same hold', async () => {
    mocks.deps = deps({ openCheckout: vi.fn().mockResolvedValue({ kind: 'dismissed' }) });
    await toPaymentStep();

    fireEvent.click(await screen.findByRole('button', { name: 'Pay ₹1,180' }));
    await screen.findByRole('heading', { name: 'Payment cancelled' });
    fireEvent.click(screen.getByRole('button', { name: 'Try again ₹1,180' }));
    await waitFor(() => {
      expect(mocks.deps.createHold).toHaveBeenCalledTimes(2);
    });

    const [first, second] = vi.mocked(mocks.deps.createHold).mock.calls;
    expect(first?.[0].idempotencyKey).toBe(second?.[0].idempotencyKey);
  });

  it('shows the reason and lets the buyer retry after a cancelled or declined payment', async () => {
    mocks.deps = deps({
      openCheckout: vi.fn().mockResolvedValue({ kind: 'dismissed', lastFailure: 'Card declined' }),
    });
    await toPaymentStep();

    fireEvent.click(await screen.findByRole('button', { name: 'Pay ₹1,180' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Card declined');
    expect(screen.getByRole('button', { name: 'Try again ₹1,180' })).toBeEnabled();
    fireEvent.click(screen.getAllByRole('button', { name: 'Back to checkout' })[0]!);
    expect(screen.getByRole('button', { name: 'Pay ₹1,180' })).toBeEnabled();
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it('discloses the server-owned test policy, Guest-paid fee components and original-paid refund distinction before payment', async () => {
    mocks.fetchQuote.mockResolvedValue({
      ...quote(118_003),
      platformFeePaise: 10_001,
      paymentFeePaise: 2_001,
      gstPaise: 6_001,
      feePolicy: TEST_FEE_POLICY,
    });
    await toPaymentStep();
    await screen.findByRole('button', { name: 'Pay ₹1,180.03' });
    const policy = screen.getByRole('region', { name: 'Test fee policy' });
    expect(policy).toHaveTextContent('Test pricing policy: Synthetic quote policy');
    expect(policy).toHaveTextContent('non-production testing; production rates are not approved');
    expect(policy).toHaveTextContent('You pay the C1RCLE booking fee and additional C1RCLE fee');
    expect(policy).toHaveTextContent('selected tickets’ admission value');
    expect(policy).toHaveTextContent(
      'full affected amount originally paid, including applicable fees and taxes',
    );
    expect(policy).toHaveTextContent('Policy version: synthetic-quote-policy-one');
    fireEvent.click(screen.getByRole('button', { name: /^Fees and GST/ }));
    expect(screen.getByText('C1RCLE booking fee').parentElement).toHaveTextContent('₹100.01');
    expect(screen.getByText('Additional C1RCLE fee').parentElement).toHaveTextContent('₹20.01');
    expect(screen.getByText('GST on fees').parentElement).toHaveTextContent('₹60.01');
    expect(mocks.deps.createHold).not.toHaveBeenCalled();
  });

  it('re-quotes for a same-total fee-policy version change before opening any payment attempt', async () => {
    const changedPolicy = { ...TEST_FEE_POLICY, version: 'synthetic-quote-policy-two' };
    mocks.fetchQuote
      .mockResolvedValueOnce({ ...quote(), feePolicy: TEST_FEE_POLICY })
      .mockResolvedValueOnce({ ...quote(), feePolicy: changedPolicy });
    mocks.deps = deps({
      createHold: vi.fn().mockResolvedValue({
        holdId: 'hold_changed_policy',
        expiresAt: '2026-10-11T18:00:00.000Z',
        status: 'active',
        convertedOrderId: null,
        pricing: { ...quote(), feePolicy: changedPolicy },
      }),
    });
    await toPaymentStep();
    fireEvent.click(await screen.findByRole('button', { name: 'Pay ₹1,180' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('The fee policy changed');
    await waitFor(() => {
      expect(mocks.fetchQuote).toHaveBeenCalledTimes(2);
    });
    expect(screen.getByRole('region', { name: 'Test fee policy' })).toHaveTextContent(
      'synthetic-quote-policy-two',
    );
    expect(mocks.deps.createAttempt).not.toHaveBeenCalled();
    expect(mocks.deps.openCheckout).not.toHaveBeenCalled();
  });

  it('re-quotes and asks again when the held price differs from the one shown', async () => {
    mocks.deps = deps({
      createHold: vi.fn().mockResolvedValue({
        holdId: 'hold_1',
        expiresAt: '2026-10-11T18:00:00.000Z',
        status: 'active',
        convertedOrderId: null,
        pricing: quote(130_000),
      }),
    });
    mocks.fetchQuote.mockResolvedValueOnce(quote(118_000)).mockResolvedValueOnce(quote(130_000));
    await toPaymentStep();

    fireEvent.click(await screen.findByRole('button', { name: 'Pay ₹1,180' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('The price changed to ₹1,300');
    expect(await screen.findByRole('button', { name: 'Pay ₹1,300' })).toBeEnabled();
    expect(mocks.deps.openCheckout).not.toHaveBeenCalled();
  });

  it('tells a buyer who paid but is not yet confirmed that they have not been charged twice', async () => {
    mocks.deps = deps({ verify: vi.fn().mockRejectedValue(new Error('timeout')) });
    await toPaymentStep();

    fireEvent.click(await screen.findByRole('button', { name: 'Pay ₹1,180' }));

    await screen.findByRole('heading', { name: 'Still checking your payment' });
    expect(screen.queryByRole('button', { name: /^(Pay|Try again)/ })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'What if it failed?' }));
    expect(screen.getByRole('link', { name: 'contact support' })).toHaveAttribute('href', '/help');
    expect(screen.getByRole('link', { name: 'Go to Tickets' })).toHaveAttribute('href', '/tickets');
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it.each([
    ['paid', 'pending-booking'],
    ['refund_requested', 'compensating-booking'],
  ])(
    'routes authoritative %s pending orders to current server status without another payment',
    async (status, id) => {
      mocks.deps = deps({
        verify: vi.fn().mockResolvedValue({
          order: { id, status, fulfillmentState: 'pending' },
          entitlements: [],
        }),
      });
      await toPaymentStep();
      fireEvent.click(await screen.findByRole('button', { name: 'Pay ₹1,180' }));
      await waitFor(() => {
        expect(mocks.push).toHaveBeenCalledWith(`/confirmation/${id}`);
      });
      expect(mocks.deps.openCheckout).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole('button', { name: /^(Pay|Try again)/ })).not.toBeInTheDocument();
      expect(screen.queryByText(/It has been refunded in full/)).not.toBeInTheDocument();
    },
  );

  it('tells a buyer whose late payment was refunded that they were refunded, not that it is processing', async () => {
    const message =
      'Your payment arrived after the reservation expired and the tickets are no longer available. It has been refunded in full.';
    mocks.deps = deps({
      verify: vi.fn().mockRejectedValue(Object.assign(new Error(message), { status: 409 })),
    });
    await toPaymentStep();

    fireEvent.click(await screen.findByRole('button', { name: 'Pay ₹1,180' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('It has been refunded in full');
    expect(screen.queryByText(/Still checking/)).not.toBeInTheDocument();
    expect(mocks.deps.waitForTickets).not.toHaveBeenCalled();
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it('sends the buyer to My Tickets when the webhook confirmed while waiting', async () => {
    mocks.deps = deps({
      verify: vi.fn().mockRejectedValue(new Error('timeout')),
      waitForTickets: vi.fn().mockResolvedValue(true),
    });
    await toPaymentStep();

    fireEvent.click(await screen.findByRole('button', { name: 'Pay ₹1,180' }));

    await waitFor(() => {
      expect(mocks.push).toHaveBeenCalledWith('/tickets');
    });
  });

  it('says so, and offers no payment, when the quote cannot be fetched', async () => {
    mocks.fetchQuote.mockRejectedValue(new Error('401'));
    await toPaymentStep();

    expect(await screen.findByText(/could not price your order/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Pay securely' })).toBeDisabled();
  });

  it('never offers payment or a synthetic confirmation for an unavailable event', async () => {
    await toPaymentStep({ ...LIVE_EVENT, purchasable: false });

    expect(screen.getByText('Tickets unavailable')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /^Pay/ })).not.toBeInTheDocument();
    expect(mocks.fetchQuote).not.toHaveBeenCalled();
    expect(screen.queryByRole('link', { name: 'Complete Payment →' })).not.toBeInTheDocument();
  });
});
