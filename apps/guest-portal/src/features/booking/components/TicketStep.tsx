'use client';

/* eslint-disable no-restricted-syntax -- the event colour, the fan of tickets and the size of each name are worked out at runtime */

import Image from 'next/image';
import Link from 'next/link';
import { useState, type CSSProperties, type MouseEvent } from 'react';

import { EventIcon } from '@/features/event-detail/components/EventIcon';
import { EventPosterArt } from '@/features/event-detail/components/EventPosterArt';
import {
  formatEventDay,
  formatEventTime,
  formatMoney,
  formatShortDay,
} from '@/features/event-detail/event-detail-format';
import { FALLBACK_IMAGE } from '@/features/event-detail/event-detail-mapping';
import { useEventColour } from '@/features/event-detail/use-event-colour';

import { admits, cannotBuyText, ticketNote, ticketPrice, type TicketNote } from '../ticket-step';

import { TicketBars } from './TicketBars';
import styles from './TicketStep.module.css';

import type {
  BookingEventFixture,
  BookingTicketAddon,
  BookingTicketTier,
} from '../types/booking.types';

type Style = CSSProperties & Record<`--${string}`, string | number>;

const FAN_SIZE = 6;
const STUB_COLOURS = ['#ffffff', '#ffb394', '#ff6b3f'] as const;

/** Where each ticket in the fan sits, counted from the front one. */
function fanStyle(depth: number, count: number): CSSProperties {
  if (count === 0) return { transform: 'scale(.96)', opacity: 0.3 };
  const pair = count === 2;
  const turn = (pair ? [-6, 9] : [-2, 10, -12, 14, -16, 18])[depth] ?? 0;
  const slide = (pair ? [-40, 44] : [0, 50, -50, 62, -58, 62])[depth] ?? 0;
  const alone = count === 1;
  return {
    transform: `translate(${String(alone ? 0 : slide)}px, ${String(-depth * 3)}px) rotate(${String(alone ? 0 : turn)}deg) scale(${String(1 - depth * 0.035)})`,
  };
}

/** Long names drop to two lines and shrink, so every name stays inside its row. */
function nameStyle(name: string): Style {
  const long = name.length > 16;
  const longestWord = Math.max(...name.split(/\s+/).map((word) => word.length));
  const perLine = long ? Math.max(longestWord, Math.ceil(name.length / 2) + 3) : name.length;
  // Two more for the number that slides in front once a ticket is picked.
  return { '--letters': perLine + 2, '--share': long ? 0.32 : 0.62 };
}

function TicketFan({
  event,
  hand,
}: {
  readonly event: BookingEventFixture;
  readonly hand: readonly { readonly tier: BookingTicketTier; readonly colour: string }[];
}) {
  const shown = hand.slice(-FAN_SIZE);
  const first = event.ticketTiers[0];
  const ghost = first ? [{ tier: first, colour: STUB_COLOURS[0] }] : [];
  const cards = shown.length > 0 ? shown : ghost;
  return (
    <div aria-hidden="true" className={styles['fan']}>
      {cards.map(({ tier, colour }, index) => {
        const depth = cards.length - 1 - index;
        return (
          <div key={index} className={styles['card']} style={fanStyle(depth, shown.length)}>
            <div className={styles['cardBody']}>
              <div className={styles['cardArt']}>
                <EventPosterArt subject={event} />
                <div
                  className={styles['cardShade']}
                  style={{ opacity: Math.min(depth * 0.14, 0.5) }}
                />
              </div>
              <div className={styles['stub']} style={{ background: colour }}>
                <div className={styles['stubText']} style={{ opacity: depth > 0 ? 0 : 1 }}>
                  <span data-long={tier.name.length > 8} className={styles['stubName']}>
                    {tier.name}
                  </span>
                  <span className={styles['stubAdmits']}>{admits(tier)}</span>
                </div>
                <TicketBars />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Stepper({
  name,
  quantity,
  maximum,
  onChange,
  small = false,
}: {
  readonly name: string;
  readonly quantity: number;
  readonly maximum: number;
  readonly onChange: (change: number) => void;
  readonly small?: boolean;
}) {
  const full = quantity >= maximum;
  const remove = (click: MouseEvent<HTMLButtonElement>) => {
    // The minus goes away with the last ticket, so the keyboard moves on to Add.
    if (quantity === 1) {
      click.currentTarget.parentElement?.querySelector<HTMLElement>('[data-more]')?.focus();
    }
    onChange(-1);
  };
  return (
    <div className={small ? styles['stepperSmall'] : styles['stepper']}>
      {quantity > 0 ? (
        <button
          type="button"
          aria-label={`Remove one ${name}`}
          className={styles['less']}
          onClick={remove}
        >
          <EventIcon name="minus" />
        </button>
      ) : null}
      {quantity > 0 ? <span className={styles['count']}>{quantity}</span> : null}
      <button
        type="button"
        data-more
        aria-label={`Add one ${name}`}
        aria-disabled={full}
        className={quantity > 0 ? styles['more'] : styles['add']}
        onClick={() => {
          if (!full) onChange(1);
        }}
      >
        {quantity > 0 ? <EventIcon name="plus" /> : 'Add'}
      </button>
    </div>
  );
}

function TicketRow({
  tier,
  index,
  quantity,
  picture,
  note,
  onChange,
}: {
  readonly tier: BookingTicketTier;
  readonly index: number;
  readonly quantity: number;
  readonly picture: string | null;
  readonly note: TicketNote | null;
  readonly onChange: (change: number) => void;
}) {
  const [open, setOpen] = useState(false);
  const closed = tier.maximumQuantity <= 0;
  const group =
    tier.admissionMode === 'per_person' && (tier.guestCount ?? 1) > 1
      ? `Group of ${String(tier.guestCount)}. Everyone gets their own pass.`
      : '';
  const about = [tier.description === tier.name ? '' : tier.description, group]
    .filter(Boolean)
    .join(' ');
  const { amount, extra } = ticketPrice(tier);
  return (
    <div
      role="group"
      aria-label={tier.name}
      data-picked={quantity > 0}
      data-closed={closed}
      className={styles['row']}
      style={{ '--row': index } as Style}
    >
      <div aria-hidden="true" className={styles['hover']} />
      <div aria-hidden="true" className={styles['window']}>
        {picture ? <Image src={picture} alt="" width={1200} height={1500} unoptimized /> : null}
        <div className={styles['windowShade']} />
      </div>
      <h2 className={styles['name']}>
        <span className={styles['nameText']} style={nameStyle(tier.name)}>
          <span aria-hidden="true" className={styles['nameCount']}>
            {quantity || 1}&nbsp;
          </span>
          <span>{tier.name}</span>
          {about ? (
            <span className={styles['chevron']} data-open={open}>
              <EventIcon name="down" size={20} />
            </span>
          ) : null}
        </span>
      </h2>
      {about ? (
        <button
          type="button"
          aria-label={`About ${tier.name}`}
          aria-expanded={open}
          className={styles['aboutButton']}
          onClick={() => {
            setOpen(!open);
          }}
        />
      ) : null}
      <p data-open={open} className={styles['about']}>
        {about}
      </p>
      <p className={styles['price']}>
        <span className={styles['amount']}>{amount}</span>
        {extra ? <span className={styles['extra']}> {extra}</span> : null}
        {note ? (
          <>
            <span className={styles['phoneOnly']}>, </span>
            <span data-few={note.few} className={styles['note']}>
              {note.text}
            </span>
          </>
        ) : null}
      </p>
      <div className={styles['controls']}>
        {closed ? null : (
          <Stepper
            name={tier.name}
            quantity={quantity}
            maximum={tier.maximumQuantity}
            onChange={onChange}
          />
        )}
      </div>
    </div>
  );
}

export function TicketStep({
  event,
  tiers,
  quantities,
  addons,
  addonQuantities,
  totalPaise,
  pending,
  error,
  upgrading,
  standalone,
  onBack,
  onChange,
  onAddonChange,
  onContinue,
}: {
  readonly event: BookingEventFixture;
  readonly tiers: readonly BookingTicketTier[];
  readonly quantities: Readonly<Record<string, number>>;
  readonly addons: readonly BookingTicketAddon[];
  readonly addonQuantities: Readonly<Record<string, Record<string, number>>>;
  readonly totalPaise: number;
  readonly pending: boolean;
  readonly error: string | null;
  readonly upgrading: boolean;
  /** On its own address, which has no navbar, rather than over the event page. */
  readonly standalone: boolean;
  readonly onBack?: (() => void) | undefined;
  readonly onChange: (tierId: string, change: number, maximum: number) => void;
  readonly onAddonChange: (tierId: string, addonId: string, quantity: number) => void;
  readonly onContinue: () => void;
}) {
  const [missingPicture, setMissingPicture] = useState(false);
  const picture =
    event.image && event.image !== FALLBACK_IMAGE && !missingPicture ? event.image : null;
  const { colour, pale } = useEventColour(picture);
  const hand = tiers.flatMap((tier, index) =>
    Array.from({ length: quantities[tier.id] ?? 0 }, () => ({
      tier,
      colour: STUB_COLOURS[index % STUB_COLOURS.length] ?? STUB_COLOURS[0],
    })),
  );
  const day = formatEventDay(event.startsAt);
  const time = formatEventTime(event.startsAt);
  const venue = event.venue === 'Venue TBA' ? 'Venue to be announced' : event.venue;
  const total = totalPaise > 0 ? formatMoney(totalPaise) : 'Free';
  const back = <EventIcon name="back" />;

  return (
    <div
      data-standalone={standalone}
      data-pale={pale}
      className={styles['page']}
      style={{ '--event-colour': colour, '--rows': Math.max(tiers.length, 1) } as Style}
    >
      <div aria-hidden="true" className={styles['backdrop']} />
      <section aria-labelledby="checkout-heading" className={styles['body']}>
        <div className={styles['head']}>
          {onBack ? (
            <button
              type="button"
              aria-label="Back to event"
              className={styles['round']}
              onClick={onBack}
            >
              {back}
            </button>
          ) : (
            <Link
              href={`/event/${encodeURIComponent(event.id)}`}
              aria-label="Back to event"
              className={styles['round']}
            >
              {back}
            </Link>
          )}
          <div aria-hidden="true" className={styles['thumb']}>
            <EventPosterArt
              subject={event}
              onMissing={() => {
                setMissingPicture(true);
              }}
            />
          </div>
          <div className={styles['headText']}>
            <h1 id="checkout-heading" className={styles['title']}>
              Choose tickets
            </h1>
            <p className={styles['summary']}>
              {event.title} at {venue}, {day}, {time}
            </p>
          </div>
        </div>

        {tiers.length > 0 ? (
          <TicketFan event={{ ...event, ticketTiers: tiers }} hand={hand} />
        ) : null}
        <div className={styles['facts']}>
          <p className={styles['factRow']}>
            <span>
              <EventIcon name="calendar" />
              {formatShortDay(event.startsAt)}
            </span>
            <span>
              <EventIcon name="clock" />
              {time}
            </span>
          </p>
          <p className={styles['factRow']}>
            <span>
              <EventIcon name="pin" />
              {venue}
            </span>
          </p>
        </div>

        {upgrading ? (
          <p className={styles['message']}>
            Pick one higher ticket. You’ll see the exact upgrade price before you pay. Your current
            ticket stays valid unless payment succeeds.
          </p>
        ) : null}

        <div className={styles['rows']}>
          {tiers.map((tier, index) => {
            const quantity = quantities[tier.id] ?? 0;
            const maximum = upgrading ? Math.min(1, tier.maximumQuantity) : tier.maximumQuantity;
            return (
              <div key={tier.id} className={styles['tier']}>
                <TicketRow
                  tier={tier}
                  index={index}
                  quantity={quantity}
                  picture={picture}
                  note={ticketNote(tier, quantity)}
                  onChange={(change) => {
                    onChange(tier.id, change, maximum);
                  }}
                />
                {quantity > 0 && tier.price.amountPaise > 0 && addons.length > 0 ? (
                  <div
                    role="group"
                    aria-label={`Extras for ${tier.name}`}
                    className={styles['extras']}
                  >
                    <h3 className={styles['extrasTitle']}>Extras for each ticket</h3>
                    {addons.map((addon) => {
                      const chosen = addonQuantities[tier.id]?.[addon.id] ?? 0;
                      const most = Math.min(addon.maxPerEntitlement, addon.availableQuantity);
                      return (
                        <div key={addon.id} className={styles['extraRow']}>
                          <p>
                            <span className={styles['extraName']}>{addon.name}</span>
                            <span className={styles['extraText']}>
                              {addon.priceInPaise > 0 ? formatMoney(addon.priceInPaise) : 'Free'}
                              {addon.description ? `, ${addon.description}` : ''}
                            </span>
                          </p>
                          {most > 0 ? (
                            <Stepper
                              small
                              name={`${addon.name} for ${tier.name}`}
                              quantity={chosen}
                              maximum={most}
                              onChange={(change) => {
                                onAddonChange(tier.id, addon.id, chosen + change);
                              }}
                            />
                          ) : (
                            <span className={styles['extraName']}>Sold out</span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : null}
              </div>
            );
          })}
          {tiers.length === 0 ? (
            <p className={styles['message']}>{cannotBuyText(event.salesStatus)}</p>
          ) : null}
        </div>

        <div className={styles['bar']}>
          <p role="status" className={styles['hidden']}>
            {hand.length === 0
              ? ''
              : `${String(hand.length)} ${hand.length === 1 ? 'ticket' : 'tickets'}, ${total}`}
          </p>
          {error ? (
            <p role="alert" className={styles['error']}>
              {error}
            </p>
          ) : null}
          {hand.length > 0 ? (
            <button type="button" disabled={pending} className={styles['cta']} onClick={onContinue}>
              <span>{pending ? 'Checking…' : 'Checkout'}</span> <span>{total}</span>
            </button>
          ) : tiers.some((tier) => tier.maximumQuantity > 0) ? (
            <p className={styles['empty']}>Add a ticket to continue</p>
          ) : null}
        </div>
      </section>
    </div>
  );
}
