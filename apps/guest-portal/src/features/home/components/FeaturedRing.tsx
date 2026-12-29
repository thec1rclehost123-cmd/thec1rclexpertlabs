'use client';

/* eslint-disable no-restricted-syntax -- each card's place on the ring is a CSS variable */

import Link from 'next/link';
import { useEffect, useRef, type CSSProperties } from 'react';

import { eventPriceLabel } from '@/components/ui/EventCards';
import { EventPosterArt } from '@/features/event-detail/components/EventPosterArt';
import { formatEventTime, formatShortDay } from '@/features/event-detail/event-detail-format';

import styles from './Home.module.css';

import type { ExploreEvent } from '@/features/explore/types/explore.types';

/** Cards needed for a ring without a gap at the back. */
const RING_CARDS = 14;
/** Past this many places from the front a card is out of sight. */
const LAST_PLACE = 4.3;
/** The live site's speed: 3.45 degrees a second, with posters 27.47 degrees apart. */
const PLACES_PER_SECOND = 3.45 / 27.47;
const MIN_RING_EVENTS = 3;

/** How many places a card is from the front, going the short way round. */
export function placeOnRing(index: number, position: number, count: number): number {
  const place = (((index - position) % count) + count) % count;
  return place > count / 2 ? place - count : place;
}

const layerOf = (place: number) => Math.round(300 - Math.abs(place) * 30);

const isLong = (title: string) =>
  title.length > 26 || title.split(/\s+/).some((word) => word.length > 11);

function RingCard({
  event,
  index,
  count,
  twin,
}: {
  readonly event: ExploreEvent;
  readonly index: number;
  /** Cards on the ring, or 0 when the cards simply stand side by side. */
  readonly count: number;
  readonly twin: boolean;
}) {
  const day = formatShortDay(event.startsAt);
  const place = count === 0 ? 0 : placeOnRing(index, 0, count);
  return (
    <Link
      href={`/event/${encodeURIComponent(event.slug)}`}
      aria-label={[
        event.title,
        day,
        formatEventTime(event.startsAt),
        event.venue,
        eventPriceLabel(event),
      ].join(', ')}
      aria-hidden={twin || undefined}
      tabIndex={twin ? -1 : undefined}
      draggable={false}
      data-card={index}
      data-front={place === 0 ? '' : undefined}
      data-far={Math.abs(place) > LAST_PLACE ? '' : undefined}
      className={styles['ringCard']}
      style={
        count === 0 ? undefined : ({ '--place': place, zIndex: layerOf(place) } as CSSProperties)
      }
    >
      <span className={styles['ringArt']}>
        <EventPosterArt subject={event} />
      </span>
      <span className={styles['ringDay']}>
        <i />
        {day}
      </span>
      <span className={styles['ringText']}>
        <span className={styles['ringVenue']}>{event.venue}</span>
        <span className={styles['ringName']} data-long={isLong(event.title) ? '' : undefined}>
          {event.title}
        </span>
        <span className={styles['ringFoot']}>
          <span>
            Featured<span className={styles['wideOnly']}> event</span>
          </span>
          <span className={styles['ringEnter']}>Enter</span>
        </span>
      </span>
    </Link>
  );
}

export function FeaturedRing({ events }: { readonly events: readonly ExploreEvent[] }) {
  const ringRef = useRef<HTMLDivElement>(null);
  const turns = events.length >= MIN_RING_EVENTS;
  const copies = turns ? Math.ceil(RING_CARDS / events.length) : 1;
  const count = events.length * copies;

  useEffect(() => {
    const ring = ringRef.current;
    if (!ring || !turns) return;
    const cards = [...ring.querySelectorAll<HTMLElement>('[data-card]')];
    const query = (text: string) =>
      typeof window.matchMedia === 'function' ? window.matchMedia(text) : null;
    const reduced = query('(prefers-reduced-motion: reduce)');
    const wide = query('(min-width: 860px)');
    let position = 0;
    let goal: number | null = null;
    let drag: { x: number; position: number } | null = null;
    let slid = false;
    let visible = false;
    let hovered = false;
    let focused = false;
    let frame = 0;
    let last = 0;

    const paint = () => {
      cards.forEach((card, index) => {
        const place = placeOnRing(index, position, cards.length);
        card.style.setProperty('--place', place.toFixed(4));
        card.style.zIndex = String(layerOf(place));
        card.toggleAttribute('data-front', Math.abs(place) < 0.5);
        card.toggleAttribute('data-far', Math.abs(place) > LAST_PLACE);
      });
    };
    const moving = () =>
      !drag && (goal !== null || (visible && !hovered && !focused && reduced?.matches === false));
    const step = (time: number) => {
      frame = 0;
      if (!moving()) return;
      frame = requestAnimationFrame(step);
      const elapsed = last ? time - last : 0;
      // By itself the ring turns slowly, so 30 steps a second is enough.
      if (goal === null && last && elapsed < 28) return;
      last = time;
      const seconds = Math.min(0.1, elapsed / 1000);
      if (goal === null) position += seconds * PLACES_PER_SECOND;
      else {
        position += (goal - position) * (1 - Math.exp(-seconds * 6));
        if (reduced?.matches !== false || Math.abs(goal - position) < 0.004) {
          position = goal;
          goal = null;
        }
      }
      paint();
    };
    const sync = () => {
      ring.toggleAttribute('data-on', visible);
      if (frame || !moving()) return;
      last = 0;
      frame = requestAnimationFrame(step);
    };

    const pointerDown = (event: PointerEvent) => {
      if (event.button !== 0) return;
      drag = { x: event.clientX, position };
      slid = false;
      goal = null;
    };
    const pointerMove = (event: PointerEvent) => {
      if (!drag) return;
      const distance = event.clientX - drag.x;
      if (Math.abs(distance) > 8) slid = true;
      if (!slid) return;
      const phone = wide?.matches === false;
      const radius = phone
        ? (cards[0]?.offsetWidth ?? 204) * 1.7
        : Math.min(ring.clientWidth * 0.48, 684);
      const spacing = radius * Math.sin(((phone ? 33.7 : 27.47) * Math.PI) / 180);
      position = drag.position - distance / Math.max(1, spacing);
      paint();
    };
    const pointerUp = () => {
      if (!drag) return;
      drag = null;
      if (slid) {
        goal = Math.round(position);
        // The click that ends a drag arrives after this event.
        setTimeout(() => {
          slid = false;
        }, 60);
      }
      sync();
    };
    const click = (event: MouseEvent) => {
      if (!slid) return;
      event.preventDefault();
      event.stopPropagation();
    };
    const pointerEnter = (event: PointerEvent) => {
      hovered = event.pointerType === 'mouse';
    };
    const pointerLeave = () => {
      hovered = false;
      pointerUp();
      sync();
    };
    const focusIn = (event: FocusEvent) => {
      const card = event.target instanceof Element ? event.target.closest('[data-card]') : null;
      if (!card?.matches(':focus-visible')) return;
      focused = true;
      goal = position + placeOnRing(Number(card.getAttribute('data-card')), position, cards.length);
      sync();
    };
    const focusOut = () => {
      focused = false;
      sync();
    };

    const observer =
      typeof IntersectionObserver === 'function'
        ? new IntersectionObserver((entries) => {
            visible = entries.at(-1)?.isIntersecting ?? false;
            sync();
          })
        : null;
    observer?.observe(ring);
    reduced?.addEventListener('change', sync);
    ring.addEventListener('pointerdown', pointerDown);
    ring.addEventListener('pointermove', pointerMove);
    ring.addEventListener('pointerup', pointerUp);
    ring.addEventListener('pointercancel', pointerUp);
    ring.addEventListener('pointerenter', pointerEnter);
    ring.addEventListener('pointerleave', pointerLeave);
    ring.addEventListener('click', click, true);
    ring.addEventListener('focusin', focusIn);
    ring.addEventListener('focusout', focusOut);
    return () => {
      cancelAnimationFrame(frame);
      observer?.disconnect();
      reduced?.removeEventListener('change', sync);
      ring.removeEventListener('pointerdown', pointerDown);
      ring.removeEventListener('pointermove', pointerMove);
      ring.removeEventListener('pointerup', pointerUp);
      ring.removeEventListener('pointercancel', pointerUp);
      ring.removeEventListener('pointerenter', pointerEnter);
      ring.removeEventListener('pointerleave', pointerLeave);
      ring.removeEventListener('click', click, true);
      ring.removeEventListener('focusin', focusIn);
      ring.removeEventListener('focusout', focusOut);
    };
  }, [count, turns]);

  return (
    <div ref={ringRef} className={turns ? styles['ring'] : styles['few']}>
      {Array.from({ length: copies }, (_, copy) =>
        events.map((event, index) => (
          <RingCard
            key={`${String(copy)}-${event.id}`}
            event={event}
            index={copy * events.length + index}
            count={turns ? count : 0}
            twin={copy > 0}
          />
        )),
      )}
      {turns ? (
        <>
          <span aria-hidden="true" className={styles['fadeLeft']} />
          <span aria-hidden="true" className={styles['fadeRight']} />
        </>
      ) : null}
    </div>
  );
}
