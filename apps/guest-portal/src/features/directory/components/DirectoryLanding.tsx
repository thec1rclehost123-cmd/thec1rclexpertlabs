'use client';

import Link from 'next/link';
import { useMemo, useRef, useState } from 'react';

import { Icon } from '@/components/ui/Icon';
import ui from '@/components/ui/ui.module.css';

import { countLabel, sharedCity } from '../place-format';
import { collectVenues, findVenues } from '../venue-list';

import styles from './DirectoryLanding.module.css';
import { PlaceHeading } from './PlaceHeading';
import { PlacePhoto } from './PlacePhoto';
import { RetryButton } from './RetryButton';

import type { VenueMatch } from '../venue-list';
import type { ExploreEvent } from '@/features/explore/types/explore.types';
import type { KeyboardEvent, ReactNode } from 'react';

type Tab = 'venues' | 'hosts';
const tabs: readonly { readonly id: Tab; readonly name: string }[] = [
  { id: 'venues', name: 'Venues' },
  { id: 'hosts', name: 'Hosts' },
];

export function DirectoryLanding({
  events,
  feedAvailable,
}: {
  readonly events: readonly ExploreEvent[];
  readonly feedAvailable: boolean;
}) {
  const [activeTab, setActiveTab] = useState<Tab>('venues');
  const [query, setQuery] = useState('');
  const tabsRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const allVenues = useMemo(() => collectVenues(events), [events]);
  const venues = useMemo(() => findVenues(allVenues, query), [allVenues, query]);
  const city = sharedCity(allVenues.map((venue) => venue.city));
  const search = query.trim();
  const showsVenues = activeTab === 'venues';

  const moveTab = (event: KeyboardEvent) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    const next: Tab = showsVenues ? 'hosts' : 'venues';
    setActiveTab(next);
    tabsRef.current?.querySelector<HTMLElement>(`#tab-${next}`)?.focus();
  };

  return (
    <div className={ui['page']}>
      <div aria-hidden="true" className={styles['wash']} />
      <div className={ui['wrap']}>
        <h1 className={styles['title']}>
          <span>Discover</span> <span>hosts &amp; venues</span>
        </h1>
        <p className={styles['intro']}>Explore public venues and spaces hosting C1RCLE events.</p>
        <div ref={tabsRef} role="tablist" aria-label="Show" className={styles['tabs']}>
          {tabs.map((tab) => (
            <button
              key={tab.id}
              id={`tab-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={activeTab === tab.id}
              aria-controls="directory-results"
              tabIndex={activeTab === tab.id ? 0 : -1}
              className={styles['tab']}
              onKeyDown={moveTab}
              onClick={() => {
                setActiveTab(tab.id);
              }}
            >
              {tab.name}
            </button>
          ))}
        </div>
        {/* Hosts can't be searched until the server can list them. */}
        {showsVenues && allVenues.length ? (
          <div className={styles['search']}>
            <Icon name="search" />
            <input
              ref={inputRef}
              type="search"
              value={query}
              aria-label="Search venues, cities or events"
              placeholder="Search venues, cities, or events…"
              autoComplete="off"
              className={styles['input']}
              onChange={(event) => {
                setQuery(event.target.value);
              }}
            />
            {query ? (
              <button
                type="button"
                aria-label="Clear search"
                className={`${ui['round'] ?? ''} ${styles['clear'] ?? ''}`}
                onClick={() => {
                  setQuery('');
                  inputRef.current?.focus();
                }}
              >
                <Icon name="close" />
              </button>
            ) : null}
          </div>
        ) : null}
        <section
          id="directory-results"
          role="tabpanel"
          aria-labelledby={`tab-${activeTab}`}
          className={styles['results']}
        >
          <PlaceHeading
            id="directory-heading"
            text={showsVenues ? 'Venues' : 'Hosts'}
            orange={showsVenues && city ? `in ${city}` : undefined}
          />
          {!showsVenues ? (
            <Message
              title="No hosts to show yet"
              text="Open any night to see who’s hosting it, then tap their name for more."
            >
              <Link href="/explore" className={ui['pill']}>
                Browse events
              </Link>
            </Message>
          ) : !feedAvailable ? (
            <Message
              title="We couldn’t load the venues"
              text="It’s on our side, not yours. Try again in a moment."
            >
              <RetryButton />
            </Message>
          ) : !allVenues.length ? (
            <Message
              title="No venues yet"
              text="Venues show up here when they have a night coming."
            >
              <Link href="/explore" className={ui['pill']}>
                Browse events
              </Link>
            </Message>
          ) : venues.length ? (
            <ul className={`${styles['grid'] ?? ''} ${search ? (styles['found'] ?? '') : ''}`}>
              {venues.map((venue) => (
                <VenueTile key={venue.id} venue={venue} />
              ))}
            </ul>
          ) : (
            <Message title={`No venues for “${search}”`} text="Try another name, city or event." />
          )}
          <p role="status" className={ui['hidden']}>
            {showsVenues && search && venues.length
              ? `${String(venues.length)} ${venues.length === 1 ? 'venue' : 'venues'} found`
              : ''}
          </p>
        </section>
      </div>
    </div>
  );
}

function Message({
  title,
  text,
  children,
}: {
  readonly title: string;
  readonly text: string;
  readonly children?: ReactNode;
}) {
  return (
    <div role="status" className={styles['message']}>
      <h3>{title}</h3>
      <p>{text}</p>
      {children}
    </div>
  );
}

function VenueTile({ venue }: { readonly venue: VenueMatch }) {
  const count = countLabel(venue.events.length);
  const under = venue.matchedEvent ?? venue.city;
  return (
    <li className={styles['tile']}>
      <Link
        href={`/venue/${encodeURIComponent(venue.slug)}`}
        aria-label={[venue.name, venue.city, count, venue.matchedEvent].filter(Boolean).join(', ')}
        className={styles['link']}
      >
        <PlacePhoto
          src={venue.image}
          sizes="(max-width: 599px) 100vw, (max-width: 1159px) 66vw, 600px"
          className={styles['photo']}
        />
        <span className={styles['shade']} />
        <span className={styles['count']}>{count}</span>
        <span className={styles['words']}>
          <span className={styles['name']}>{venue.name}</span>
          {under ? <span className={styles['under']}>{under}</span> : null}
        </span>
      </Link>
    </li>
  );
}
