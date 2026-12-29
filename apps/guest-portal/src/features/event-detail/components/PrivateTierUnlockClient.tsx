'use client';

import { useState } from 'react';

import {
  eventPublicDetailDtoSchema,
  publicTicketTierListResponseSchema,
  redeemTicketAccessCodeSchema,
  ticketAccessGrantDtoSchema,
} from '@c1rcle/contracts';

import { toBookingEventFromPublicDetail } from '@/features/booking/booking-mapping';
import { bffClient } from '@/lib/bff/bff-client';
import { csrfHeaders } from '@/lib/bff/csrf';

import { toEventDetailFixture } from '../event-detail-mapping';

import { EventDetailView } from './EventDetailView';
import styles from './EventDetailView.module.css';
import { EventMessage } from './EventMessage';
import { EventTicketSelectorClient } from './EventTicketSelectorClient';

import type {
  EventAccentTone,
  EventDetailFixture,
  EventDetailTicketTier,
} from '../types/event-detail.types';
import type { BookingEventFixture } from '@/features/booking/types/booking.types';

/** The shortest code the server accepts. */
const MIN_CODE_LENGTH = 20;

export function PrivateTierUnlockClient({
  eventId,
  accentTone,
  referralCode,
  standalone = false,
}: {
  eventId: string;
  accentTone: EventAccentTone;
  referralCode?: string;
  /** The whole page, for a night that stays hidden until a code is entered. */
  standalone?: boolean;
}) {
  const [code, setCode] = useState('');
  const [grantId, setGrantId] = useState<string | null>(null);
  const [tiers, setTiers] = useState<readonly EventDetailTicketTier[]>([]);
  const [privateEvent, setPrivateEvent] = useState<EventDetailFixture | null>(null);
  const [checkoutEvent, setCheckoutEvent] = useState<BookingEventFixture | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);

  async function unlock() {
    const entered = code.trim();
    if (entered.length < MIN_CODE_LENGTH) {
      setError(
        entered ? 'That code is too short. Check it and try again.' : 'Enter your code first.',
      );
      return;
    }
    setBusy(true);
    setError(null);
    setTiers([]);
    setPrivateEvent(null);
    setGrantId(null);
    try {
      const input = redeemTicketAccessCodeSchema.parse({ code: entered });
      const grant = await bffClient.post({
        path: '/api/ticket-access-codes/redeem',
        body: input,
        headers: csrfHeaders(),
        schema: ticketAccessGrantDtoSchema,
      });
      if (standalone && grant.scope === 'event') {
        const event = await bffClient.get({
          path: `/api/public/events/${encodeURIComponent(eventId)}`,
          headers: { 'x-ticket-access-grant-id': grant.id },
          schema: eventPublicDetailDtoSchema,
        });
        const unlocked = await bffClient.get({
          path: `/api/public/events/${encodeURIComponent(eventId)}/tiers`,
          headers: { 'x-ticket-access-grant-id': grant.id },
          schema: publicTicketTierListResponseSchema,
        });
        setPrivateEvent(toEventDetailFixture(event, unlocked.items));
        setCheckoutEvent(toBookingEventFromPublicDetail(event, unlocked.items));
        setGrantId(grant.id);
        setCode('');
        return;
      }
      const unlocked = await bffClient.get({
        path: `/api/public/events/${encodeURIComponent(eventId)}/tiers`,
        headers: { 'x-ticket-access-grant-id': grant.id },
        schema: publicTicketTierListResponseSchema,
      });
      const mapped = unlocked.items.map((tier) => ({
        id: tier.id,
        name: tier.name,
        description: tier.description,
        price:
          tier.priceInPaise === 0
            ? null
            : { amountPaise: tier.priceInPaise, currency: 'INR' as const },
        availabilityLabel:
          tier.availableQuantity === 0 ? 'Sold out' : `${String(tier.availableQuantity)} available`,
        availableQuantity: tier.availableQuantity,
        ...(tier.guestCount === undefined ? {} : { guestCount: tier.guestCount }),
        ...(tier.admissionMode === undefined ? {} : { admissionMode: tier.admissionMode }),
      }));
      setTiers(mapped);
      setGrantId(grant.id);
      setCode('');
      if (!mapped.length)
        setError('That code works, but there are no tickets to book with it right now.');
    } catch {
      setError('That code didn’t work. Check it and try again.');
    } finally {
      setBusy(false);
    }
  }

  if (privateEvent && checkoutEvent && grantId) {
    return (
      <EventDetailView
        event={privateEvent}
        checkoutEvent={checkoutEvent}
        accessGrantId={grantId}
        {...(referralCode ? { referralCode } : {})}
      />
    );
  }

  const form = (
    <form
      className={styles['codeForm']}
      onSubmit={(submitEvent) => {
        submitEvent.preventDefault();
        void unlock();
      }}
    >
      <label htmlFor="ticket-access-code" className={styles['label']}>
        {standalone ? 'Your code' : 'Private ticket code'}
      </label>
      <div className={styles['field']}>
        <input
          id="ticket-access-code"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          value={code}
          onChange={(event) => {
            setCode(event.target.value);
            setError(null);
          }}
          aria-describedby="ticket-access-help"
        />
        <button type="submit" disabled={busy} className={styles['fieldButton']}>
          {busy ? 'Checking…' : 'Unlock'}
        </button>
      </div>
      <p id="ticket-access-help" className={styles['fieldHelp']}>
        You need to be logged in. Each code works a set number of times.
      </p>
      {error ? (
        <p role="alert" className={styles['fieldError']}>
          {error}
        </p>
      ) : null}
    </form>
  );
  const unlockedTickets =
    grantId && tiers.length ? (
      <div className={styles['unlocked']}>
        <EventTicketSelectorClient
          accentTone={accentTone}
          eventId={eventId}
          tiers={tiers}
          accessGrantId={grantId}
          initialVisibleCount={3}
          headerNote="Private access"
          {...(referralCode ? { referralCode } : {})}
        />
      </div>
    ) : null;

  if (standalone) {
    return (
      <EventMessage
        title="Enter your code"
        text="This night is private, or the link is wrong. The host gives a code to the people they invite."
      >
        {form}
        {unlockedTickets}
      </EventMessage>
    );
  }
  return (
    <div>
      {open ? (
        form
      ) : (
        <button
          type="button"
          className={styles['textButton']}
          onClick={() => {
            setOpen(true);
          }}
        >
          Have a private ticket code?
        </button>
      )}
      {unlockedTickets}
    </div>
  );
}
