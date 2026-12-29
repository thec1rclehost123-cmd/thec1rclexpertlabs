'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';

import { Icon } from '@/components/ui/Icon';
import { EventPosterArt } from '@/features/event-detail/components/EventPosterArt';
import { formatEventDay, formatEventTime } from '@/features/event-detail/event-detail-format';

import styles from './Explore.module.css';

import type { ExploreEvent } from '../types/explore.types';

const SLIDE_MS = 6000;
const TICK_MS = 500;
const SWIPE_PX = 36;
const FALLBACK_IMAGE = '/c1rcle-logo.webp';

/** Long names get a smaller size, so they stay beside the poster. */
function titleSize(title: string): 'normal' | 'long' | 'longest' {
  const word = Math.max(0, ...title.split(/\s+/).map((part) => part.length));
  if (title.length > 44 || word > 14) return 'longest';
  return title.length > 20 || word > 9 ? 'long' : 'normal';
}

export function ExploreHeroCarouselClient({ events }: { events: readonly ExploreEvent[] }) {
  const sectionRef = useRef<HTMLElement>(null);
  const startX = useRef<number | null>(null);
  const [active, setActive] = useState(0);
  const [hold, setHold] = useState(false);
  const count = events.length;

  // Moves on by itself, and waits while a mouse or the keyboard is on it, or it can't be seen.
  useEffect(() => {
    if (count < 2 || hold) return;
    let shown = 0;
    const timer = window.setInterval(() => {
      const calm =
        typeof window.matchMedia === 'function' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      const bottom = sectionRef.current?.getBoundingClientRect().bottom ?? 0;
      if (calm || document.hidden || bottom < 0) return;
      shown += TICK_MS;
      if (shown >= SLIDE_MS) setActive((current) => (current + 1) % count);
    }, TICK_MS);
    return () => {
      window.clearInterval(timer);
    };
  }, [active, count, hold]);

  if (count === 0) return null;

  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- only pauses and swipes; the pager buttons do the same for everyone
    <section
      ref={sectionRef}
      aria-label="Featured nights"
      className={styles['hero']}
      onPointerEnter={(event) => {
        if (event.pointerType === 'mouse') setHold(true);
      }}
      onPointerLeave={() => {
        setHold(false);
      }}
      onFocus={(event) => {
        if (event.target.matches(':focus-visible')) setHold(true);
      }}
      onBlur={() => {
        setHold(false);
      }}
      onPointerDown={(event) => {
        startX.current = event.pointerType === 'mouse' ? null : event.clientX;
      }}
      onPointerCancel={() => {
        startX.current = null;
      }}
      onPointerUp={(event) => {
        if (startX.current === null) return;
        const moved = event.clientX - startX.current;
        startX.current = null;
        if (Math.abs(moved) >= SWIPE_PX) {
          setActive((current) => (current + (moved < 0 ? 1 : count - 1)) % count);
        }
      }}
    >
      {events.map((event, index) => (
        <HeroBackdrop key={event.id} image={event.image} on={index === active} />
      ))}
      <div aria-hidden="true" className={styles['heroShade']} />

      {events.map((event, index) => {
        const href = `/event/${encodeURIComponent(event.slug)}`;
        const day = formatEventDay(event.startsAt);
        const time = formatEventTime(event.startsAt);
        const place = event.cityKey ? `${event.venue}, ${event.city}` : event.venue;
        const onSale = !event.salesStatus || event.salesStatus === 'on_sale';
        return (
          <div
            key={event.id}
            aria-hidden={index !== active}
            data-on={index === active}
            className={styles['slide']}
          >
            <Link
              href={href}
              aria-label={[event.title, day, time, place].join(', ')}
              className={styles['heroPoster']}
            >
              <EventPosterArt subject={event} hero={index === 0} />
            </Link>
            <div className={styles['heroWords']}>
              <h2 data-size={titleSize(event.title)} className={styles['heroTitle']}>
                {event.title}
              </h2>
              <div className={styles['heroFacts']}>
                <span>
                  <Icon name="calendar" />
                  {day}
                </span>
                <span>
                  <Icon name="clock" />
                  {time}
                </span>
                <span>
                  <Icon name="pin" />
                  {place}
                </span>
              </div>
              {event.summary ? <p className={styles['heroSummary']}>{event.summary}</p> : null}
              <Link href={href} className={styles['heroButton']}>
                {onSale ? 'Get tickets' : 'View event'}
              </Link>
            </div>
          </div>
        );
      })}

      {count > 1 ? (
        <div role="group" aria-label="Choose a featured night" className={styles['pager']}>
          {events.map((event, index) => (
            <button
              key={event.id}
              type="button"
              aria-label={`Show ${event.title}`}
              aria-pressed={index === active}
              onClick={() => {
                setActive(index);
              }}
            >
              <i aria-hidden="true" />
            </button>
          ))}
        </div>
      ) : null}
    </section>
  );
}

function HeroBackdrop({ image, on }: { readonly image: string; readonly on: boolean }) {
  const [failedSource, setFailedSource] = useState<string | null>(null);
  return (
    <div aria-hidden="true" data-on={on} className={styles['backdrop']}>
      {image && image !== FALLBACK_IMAGE && failedSource !== image ? (
        <Image
          src={image}
          alt=""
          fill
          unoptimized
          sizes="100vw"
          onError={() => {
            setFailedSource(image);
          }}
        />
      ) : null}
    </div>
  );
}
