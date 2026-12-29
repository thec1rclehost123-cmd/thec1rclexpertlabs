'use client';

/* eslint-disable no-restricted-syntax -- the page colour comes from the poster at runtime */

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Suspense,
  use,
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
  type Ref,
} from 'react';
import { createPortal } from 'react-dom';

import { CheckoutView } from '@/features/booking/components/CheckoutView';
import { useTicketAccessGrantId } from '@/lib/access/use-ticket-access-grant-id';

import { QUIET_EVENT_COLOUR } from '../event-colour';
import { formatEventDay, formatEventTime } from '../event-detail-format';
import { FALLBACK_CITY, FALLBACK_IMAGE, FALLBACK_VENUE } from '../event-detail-mapping';
import { acceptsPrivateCode, eventOffer } from '../event-offer';
import { useDialogFocus } from '../use-dialog-focus';
import { useEventColour } from '../use-event-colour';

import styles from './EventDetailView.module.css';
import { EventIcon } from './EventIcon';
import { EventPhoto } from './EventPhoto';
import { EventPosterPanel } from './EventPosterPanel';
import { EventSections } from './EventSections';
import { EventShareSheet } from './EventShareSheet';
import { EventTicketSelectorClient } from './EventTicketSelectorClient';
import { GuestlistPreviewClient } from './GuestlistPreviewClient';
import { MoreNights } from './MoreNights';
import { PrivateTierUnlockClient } from './PrivateTierUnlockClient';
import { StickyEventCheckoutCta } from './StickyEventCheckoutCta';

import type { EventDetailFixture } from '../types/event-detail.types';
import type { BookingEventFixture } from '@/features/booking/types/booking.types';
import type { ExploreEvent } from '@/features/explore/types/explore.types';

function WhoItem({
  label,
  name,
  href,
  image,
}: {
  readonly label: string;
  readonly name: string;
  readonly href: string | null;
  readonly image?: string | undefined;
}) {
  const content = (
    <>
      <EventPhoto
        src={image}
        alt=""
        width={48}
        height={48}
        className={styles['whoArt']}
        fallback={
          <span aria-hidden="true" className={styles['whoArt']}>
            {name.slice(0, 1).toUpperCase()}
          </span>
        }
      />
      <span className={styles['whoText']}>
        <span className={styles['whoRole']}>{label}</span>{' '}
        <span className={styles['whoName']}>{name}</span>
      </span>
    </>
  );
  return href ? (
    <Link href={href} className={styles['whoItem']}>
      {content}
    </Link>
  ) : (
    <div className={styles['whoItem']}>{content}</div>
  );
}

function MoreLikeThis({
  nights,
  ref,
}: {
  readonly nights: readonly ExploreEvent[] | Promise<readonly ExploreEvent[]>;
  readonly ref: Ref<HTMLElement>;
}) {
  const events = 'then' in nights ? use(nights) : nights;
  return events.length > 0 ? (
    <section ref={ref} aria-labelledby="more-nights-heading" className={styles['moreWrap']}>
      <h2 id="more-nights-heading" className={styles['heading']}>
        More like this
      </h2>
      <MoreNights events={events.slice(0, 6)} />
    </section>
  ) : null;
}

export function EventDetailView({
  event,
  checkoutEvent,
  recommendations = [],
  referralCode,
  accessGrantId,
  saveAction,
  saveCta,
  peopleAction,
}: {
  event: EventDetailFixture;
  checkoutEvent: BookingEventFixture;
  /** Still loading is fine: the page shows first and these follow. */
  recommendations?: readonly ExploreEvent[] | Promise<readonly ExploreEvent[]>;
  referralCode?: string;
  accessGrantId?: string;
  /** The round heart on the poster. */
  saveAction?: ReactNode;
  /** The same save, as the main button, for nights that aren't on sale yet. */
  saveCta?: ReactNode;
  /** The way into who's going, when the host has switched it on. */
  peopleAction?: ReactNode;
}) {
  const router = useRouter();
  const grantFromUrl = useTicketAccessGrantId();
  const effectiveGrantId = accessGrantId ?? grantFromUrl;
  const offer = eventOffer(event);
  const past = event.lifecycle === 'completed';
  const postponed = event.lifecycle === 'postponed' || event.salesStatus === 'postponed';

  const [posterMissing, setPosterMissing] = useState(false);
  const hasPoster = event.image !== '' && event.image !== FALLBACK_IMAGE && !posterMissing;
  const poster = useEventColour(hasPoster ? event.image : null);
  const colour = offer.over ? QUIET_EVENT_COLOUR : poster.colour;

  const [sharing, setSharing] = useState(false);
  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const ctaRef = useRef<HTMLButtonElement>(null);
  const checkoutDialogRef = useRef<HTMLDialogElement>(null);
  const moreRef = useRef<HTMLElement>(null);
  const ticketsRef = useRef<HTMLElement>(null);
  const closeShare = useCallback(() => {
    setSharing(false);
  }, []);
  const leaveCheckout = useCallback(() => {
    setCheckoutOpen(false);
    window.requestAnimationFrame(() => ctaRef.current?.focus());
  }, []);
  // The ticket screen fills the page, so the browser's Back button has to close it too.
  const closeCheckout = useCallback(() => {
    leaveCheckout();
    window.history.back();
  }, [leaveCheckout]);
  const openCheckout = () => {
    window.history.pushState(null, '', window.location.href);
    setCheckoutOpen(true);
  };
  useEffect(() => {
    if (!checkoutOpen) return;
    window.addEventListener('popstate', leaveCheckout);
    return () => {
      window.removeEventListener('popstate', leaveCheckout);
    };
  }, [checkoutOpen, leaveCheckout]);
  useDialogFocus(checkoutOpen, checkoutDialogRef, closeCheckout);

  const venueKnown = event.venue !== FALLBACK_VENUE;
  const venue = venueKnown ? event.venue : 'Venue to be announced';
  const city = event.city === FALLBACK_CITY ? '' : event.city;
  const place = [venue, city].filter(Boolean).join(', ');
  const day = postponed ? 'New date to come' : formatEventDay(event.startsAt);
  const time = formatEventTime(event.startsAt);
  const dayAndTime = postponed ? day : `${day}, ${time}`;
  const hostIsVenue = event.host !== '' && event.host === event.venue;
  const showHost = event.host !== '' && !hostIsVenue;
  const hostHref = event.hostId ? `/host/${encodeURIComponent(event.hostId)}` : null;
  const venueHref = event.venueId ? `/venue/${encodeURIComponent(event.venueId)}` : null;
  const showsSelector = Boolean(effectiveGrantId) && offer.action === 'tickets';

  const showOtherNights = () => {
    if (moreRef.current) {
      moreRef.current.scrollIntoView({ block: 'start', behavior: 'smooth' });
    } else {
      router.push('/explore');
    }
  };
  const act = () => {
    if (offer.action === 'tickets') {
      // A code typed on this page is only known to the list below, not to the checkout window.
      if (accessGrantId && !grantFromUrl) {
        ticketsRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      } else {
        openCheckout();
      }
    } else if (offer.action === 'retry') {
      router.refresh();
    } else {
      showOtherNights();
    }
  };
  const savesFromCta = offer.action === 'save' && Boolean(saveCta);

  return (
    <div className={styles['page']} style={{ '--event-colour': colour } as CSSProperties}>
      <div aria-hidden="true" className={styles['backdrop']}>
        {hasPoster && !offer.over ? (
          <Image
            src={event.image}
            alt=""
            width={1200}
            height={1500}
            unoptimized
            className={poster.pale ? styles['paleGlow'] : undefined}
          />
        ) : null}
      </div>

      <div className={styles['columns']}>
        <div className={styles['left']}>
          <h1 className={styles['hidden']}>{event.title}</h1>
          <EventPosterPanel
            event={event}
            dimmed={offer.over}
            onMissing={() => {
              setPosterMissing(true);
            }}
          >
            <div className={styles['actions']}>
              {savesFromCta ? null : saveAction}
              <button
                type="button"
                aria-label="Share event"
                className={styles['round']}
                onClick={() => {
                  setSharing(true);
                }}
              >
                <EventIcon name="share" />
              </button>
            </div>
          </EventPosterPanel>
          <div className={styles['ctaBar']}>
            {savesFromCta ? (
              saveCta
            ) : offer.action === 'save' ? (
              <StickyEventCheckoutCta
                calm
                label="See other nights"
                detail={offer.detail}
                onClick={showOtherNights}
              />
            ) : (
              <StickyEventCheckoutCta
                ref={ctaRef}
                label={offer.label}
                detail={offer.detail}
                calm={offer.action === 'more'}
                onClick={act}
              />
            )}
          </div>
        </div>

        <div className={styles['details']}>
          <div className={styles['intro']}>
            <div className={styles['when']}>
              {hasPoster ? <p className={styles['name']}>{event.title}</p> : null}
              <p className={styles['day']}>{day}</p>
              <p className={styles['timePlace']}>
                {postponed
                  ? `At ${place}`
                  : venueKnown
                    ? `${time} at ${place}`
                    : `${time}. ${place}`}
              </p>
            </div>
            <div className={styles['pill']}>
              {hasPoster ? <p className={styles['name']}>{event.title}</p> : null}
              <p className={styles['pillRow']}>
                <EventIcon name="pin" />
                <span>{place}</span>
              </p>
              <p className={styles['pillRow']}>
                <EventIcon name="calendar" />
                <span>{dayAndTime}</span>
              </p>
            </div>
            {offer.notice ? (
              <div role="status" className={styles['notice']}>
                <p className={styles['noticeTitle']}>{offer.notice.title}</p>
                <p className={styles['noticeText']}>{offer.notice.text}</p>
              </div>
            ) : null}
          </div>

          {event.lifecycle === 'cancelled' ? null : event.guests.length > 0 ? (
            <GuestlistPreviewClient guests={event.guests} past={past} />
          ) : (
            peopleAction
          )}

          {showHost || venueKnown ? (
            <div className={showHost && venueKnown ? styles['who'] : styles['whoAlone']}>
              {showHost ? <WhoItem label="Host" name={event.host} href={hostHref} /> : null}
              {venueKnown ? (
                <WhoItem
                  label={hostIsVenue ? 'Venue and host' : 'Venue'}
                  name={event.venue}
                  href={venueHref ?? (hostIsVenue ? hostHref : null)}
                  image={event.venueImage}
                />
              ) : null}
            </div>
          ) : null}

          <div className={styles['sections']}>
            {showsSelector && effectiveGrantId ? (
              <section ref={ticketsRef} aria-label="Your tickets">
                <EventTicketSelectorClient
                  accentTone={event.accentTone}
                  eventId={event.slug}
                  tiers={event.ticketTiers}
                  headerNote={event.ticketNote ?? 'Ticket options'}
                  accessGrantId={effectiveGrantId}
                  {...(referralCode ? { referralCode } : {})}
                />
              </section>
            ) : null}
            <EventSections
              event={event}
              codeEntry={
                acceptsPrivateCode(event) && !accessGrantId ? (
                  <PrivateTierUnlockClient
                    eventId={event.slug}
                    accentTone={event.accentTone}
                    {...(referralCode ? { referralCode } : {})}
                  />
                ) : null
              }
            />
          </div>
        </div>
      </div>

      <Suspense fallback={null}>
        <MoreLikeThis ref={moreRef} nights={recommendations} />
      </Suspense>
      <div className={styles['end']} />

      {sharing ? (
        <EventShareSheet
          referralCode={referralCode}
          event={event}
          when={dayAndTime}
          where={place}
          onClose={closeShare}
        />
      ) : null}
      {checkoutOpen && typeof document !== 'undefined'
        ? createPortal(
            <dialog
              open
              ref={checkoutDialogRef}
              aria-modal="true"
              aria-label={`Checkout for ${event.title}`}
              tabIndex={-1}
              className={styles['checkout']}
            >
              <CheckoutView event={checkoutEvent} eventSlug={event.slug} onClose={closeCheckout} />
            </dialog>,
            document.body,
          )
        : null}
    </div>
  );
}
