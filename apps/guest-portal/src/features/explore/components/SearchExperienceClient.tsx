'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';

import { createApiClient } from '@c1rcle/api-client';
import { eventDtoSchema, paginatedSchema, venueDtoSchema } from '@c1rcle/contracts';

import { EventCard } from '@/components/ui/EventCards';
import { Icon } from '@/components/ui/Icon';
import ui from '@/components/ui/ui.module.css';

import {
  categoryLabel,
  countEvents,
  deriveCategories,
  filterExploreEvents,
  isFreeEvent,
  isNewYearsEve,
  matchVenues,
} from '../explore-filtering';
import { deriveCities, toExploreEvent } from '../explore-mapping';

import explore from './Explore.module.css';
import { ExploreMessage, messageButtonClass } from './ExploreMessage';
import styles from './Search.module.css';
import { SearchCardsLoading, SearchPageFrame } from './SearchPageFrame';

import type { ExploreCity, ExploreDateFilter, ExploreEvent } from '../types/explore.types';
import type { VenueDto } from '@c1rcle/contracts';

const searchClient = createApiClient({ maxRetries: 0, timeoutMs: 10_000 });
const searchResponseSchema = paginatedSchema(eventDtoSchema);

export function SearchExperienceClient({
  events,
  cities,
  initialQuery = '',
  initialCity = '',
  initialCategory = '',
  initialWeekend = false,
  initialNye = false,
  initialFree = false,
}: {
  events: readonly ExploreEvent[];
  cities: readonly ExploreCity[];
  initialQuery?: string;
  initialCity?: string;
  initialCategory?: string;
  initialWeekend?: boolean;
  initialNye?: boolean;
  initialFree?: boolean;
}) {
  const [query, setQuery] = useState(initialQuery);
  const [city, setCity] = useState(initialCity);
  const [category, setCategory] = useState(initialCategory);
  const [date, setDate] = useState<ExploreDateFilter>(
    initialWeekend ? 'weekend' : initialNye ? 'nye' : 'any',
  );
  const [free, setFree] = useState(initialFree);
  const [attempt, setAttempt] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const [searchState, setSearchState] = useState<{
    query: string;
    status: 'idle' | 'loading' | 'ready' | 'error';
    events: ExploreEvent[];
  }>({ query: '', status: 'idle', events: [] });

  useEffect(() => {
    const normalizedQuery = query.trim();
    if (!normalizedQuery) {
      return;
    }

    let active = true;
    const timer = window.setTimeout(() => {
      setSearchState({ query: normalizedQuery, status: 'loading', events: [] });
      void (async () => {
        try {
          const page = await searchClient.get({
            path: '/api/v2/public/search',
            query: { q: normalizedQuery, limit: 100 },
            schema: searchResponseSchema,
          });
          const venueIds = [
            ...new Set(
              page.items.map((event) => event.venueId).filter((id): id is string => id !== null),
            ),
          ];
          const venueEntries = await Promise.all(
            venueIds.map(async (venueId) => {
              try {
                const venue = await searchClient.get({
                  path: `/api/v2/public/venues/by-id/${encodeURIComponent(venueId)}`,
                  schema: venueDtoSchema,
                });
                return [venueId, venue] as const;
              } catch {
                return [venueId, null] as const;
              }
            }),
          );
          const venues = new Map<string, VenueDto | null>(venueEntries);
          if (active) {
            setSearchState({
              query: normalizedQuery,
              status: 'ready',
              events: page.items.map((event) =>
                toExploreEvent(
                  event,
                  event.venueId ? (venues.get(event.venueId) ?? null) : null,
                  null,
                ),
              ),
            });
          }
        } catch {
          if (active) setSearchState({ query: normalizedQuery, status: 'error', events: [] });
        }
      })();
    }, 250);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query, attempt]);

  const normalizedQuery = query.trim();
  const searchReady =
    normalizedQuery && searchState.query === normalizedQuery && searchState.status === 'ready';
  const searchLoading =
    normalizedQuery && (searchState.query !== normalizedQuery || searchState.status === 'loading');
  const searchFailed =
    normalizedQuery && searchState.query === normalizedQuery && searchState.status === 'error';
  const resultEvents = useMemo(() => {
    if (!normalizedQuery) return events;
    const byId = new Map(
      filterExploreEvents(events, {
        search: query,
        city: '',
        category: '',
        date: 'any',
        sort: 'soonest',
      }).map((event) => [event.id, event]),
    );
    if (searchReady) for (const event of searchState.events) byId.set(event.id, event);
    return [...byId.values()];
  }, [events, normalizedQuery, query, searchReady, searchState.events]);
  const resultCities = normalizedQuery
    ? [
        ...new Map(
          [...cities, ...deriveCities(resultEvents)].map((option) => [option.value, option]),
        ).values(),
      ]
    : cities;

  useEffect(() => {
    const url = new URL(window.location.href);
    for (const [key, value] of [
      ['q', query],
      ['city', city],
      ['category', category],
      ['date', date === 'any' ? '' : date],
      ['free', free ? '1' : ''],
    ] as const) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    window.history.replaceState(null, '', `${url.pathname}${url.search}${url.hash}`);
  }, [query, city, category, date, free]);
  const categories = useMemo(() => deriveCategories(resultEvents), [resultEvents]);
  const matches = useMemo(
    () =>
      filterExploreEvents(resultEvents, {
        search: '',
        city,
        category,
        date,
        sort: 'soonest',
        free,
      }),
    [category, city, date, free, resultEvents],
  );
  const venues = useMemo(() => matchVenues(resultEvents, query), [query, resultEvents]);
  const filtered = Boolean(category || city || free) || date !== 'any';

  // The pressed button can go away, so the keyboard stays in the search box.
  function clear(withFilters: boolean) {
    setQuery('');
    if (withFilters) {
      setCity('');
      setCategory('');
      setDate('any');
      setFree(false);
    }
    inputRef.current?.focus();
  }

  const chips: { key: string; label: string; on: boolean; press: () => void }[] = [
    {
      key: 'weekend',
      label: 'This weekend',
      on: date === 'weekend',
      press: () => {
        setDate(date === 'weekend' ? 'any' : 'weekend');
      },
    },
    // The mapping gives events without a type the word "Events", which says nothing as a chip.
    ...categories
      .filter((item) => item !== 'Events' || category === item)
      .map((item) => ({
        key: `type-${item}`,
        label: categoryLabel(item),
        on: category === item,
        press: () => {
          setCategory(category === item ? '' : item);
        },
      })),
  ];
  if (date === 'nye' || resultEvents.some((event) => isNewYearsEve(event.startsAt))) {
    chips.push({
      key: 'nye',
      label: 'New Year’s Eve',
      on: date === 'nye',
      press: () => {
        setDate(date === 'nye' ? 'any' : 'nye');
      },
    });
  }
  if (free || resultEvents.some(isFreeEvent)) {
    chips.push({
      key: 'free',
      label: 'Free',
      on: free,
      press: () => {
        setFree(!free);
      },
    });
  }
  for (const option of resultCities) {
    if (option.value) {
      chips.push({
        key: `city-${option.value}`,
        label: option.label,
        on: city === option.value,
        press: () => {
          setCity(city === option.value ? '' : option.value);
        },
      });
    }
  }

  const soon = events
    .toSorted((left, right) => Date.parse(left.startsAt) - Date.parse(right.startsAt))
    .slice(0, 5);

  return (
    <SearchPageFrame>
      <form
        role="search"
        action="/search"
        onSubmit={(event) => {
          // Results are already on the page. This only puts a phone's keyboard away.
          event.preventDefault();
          inputRef.current?.blur();
        }}
        className={styles['box']}
      >
        <Icon name="search" />
        <input
          ref={inputRef}
          type="search"
          name="q"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
          }}
          placeholder="Search events, venues, and cities…"
          aria-label="Search events, venues and cities"
          autoComplete="off"
          enterKeyHint="search"
        />
        {query ? (
          <button
            type="button"
            onClick={() => {
              clear(false);
            }}
            aria-label="Clear search"
            className={`${ui['round'] ?? ''} ${styles['clear'] ?? ''}`}
          >
            <Icon name="close" />
          </button>
        ) : null}
      </form>
      <div role="group" aria-label="Quick searches" className={styles['chips']}>
        {chips.map((chip) => (
          <button key={chip.key} type="button" aria-pressed={chip.on} onClick={chip.press}>
            {chip.label}
          </button>
        ))}
      </div>

      {searchFailed ? (
        <ExploreMessage
          role="alert"
          compact
          title="Couldn’t search"
          text="Check your connection and try again."
        >
          <button
            type="button"
            onClick={() => {
              setSearchState({ query: normalizedQuery, status: 'loading', events: [] });
              setAttempt((count) => count + 1);
            }}
            className={messageButtonClass}
          >
            Try again
          </button>
        </ExploreMessage>
      ) : searchLoading ? (
        <section className={styles['found']}>
          <SearchCardsLoading label="Searching…" />
        </section>
      ) : (
        <>
          {matches.length > 0 ? (
            <section className={styles['found']}>
              <h2 className={styles['subtitle']}>
                <span role="status">
                  {normalizedQuery || filtered ? countEvents(matches.length) : 'Upcoming events'}
                </span>
              </h2>
              <div className={explore['grid']}>
                {matches.map((event) => (
                  <EventCard key={event.id} event={event} />
                ))}
              </div>
            </section>
          ) : null}

          {matches.length === 0 && (filtered || venues.length === 0) ? (
            <section>
              <div className={styles['nothing']}>
                <div role="status">
                  <h2>
                    {normalizedQuery
                      ? `No results for “${normalizedQuery}”`
                      : filtered
                        ? 'No events match'
                        : 'No events yet'}
                  </h2>
                  <p>
                    {soon.length === 0
                      ? 'Check back soon for new nights.'
                      : normalizedQuery
                        ? 'Check the spelling, or pick one of the nights below.'
                        : 'Pick one of the nights below.'}
                  </p>
                </div>
                {filtered ? (
                  <button
                    type="button"
                    onClick={() => {
                      clear(true);
                    }}
                    className={ui['grey']}
                  >
                    Clear filters
                  </button>
                ) : null}
              </div>
              {soon.length > 0 ? (
                <>
                  <h2 className={styles['subtitle']}>Upcoming events</h2>
                  <div className={explore['grid']}>
                    {soon.map((event) => (
                      <EventCard key={event.id} event={event} />
                    ))}
                  </div>
                </>
              ) : null}
            </section>
          ) : null}

          {venues.length > 0 ? (
            <section className={styles['venues']}>
              <h2 className={styles['venuesTitle']}>Venues</h2>
              <div className={styles['venueList']}>
                {venues.map((venue) => (
                  <Link
                    key={venue.slug}
                    href={`/venue/${encodeURIComponent(venue.slug)}`}
                    className={styles['venue']}
                  >
                    <span aria-hidden="true" className={styles['venueMark']}>
                      {venue.name.replace(/^the /i, '').slice(0, 1).toUpperCase()}
                    </span>
                    <span className={styles['venueWords']}>
                      <span>{venue.name}</span>
                      <span>{venue.city ? `Venue, ${venue.city}` : 'Venue'}</span>
                    </span>
                    <Icon name="next" />
                  </Link>
                ))}
              </div>
            </section>
          ) : null}
        </>
      )}
      <Link href="/explore" className={ui['hidden']}>
        Back to Explore
      </Link>
    </SearchPageFrame>
  );
}
