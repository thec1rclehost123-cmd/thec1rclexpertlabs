'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';

import { EventCard } from '@/components/ui/EventCards';
import { Icon } from '@/components/ui/Icon';
import ui from '@/components/ui/ui.module.css';

import {
  categoryLabel,
  cityName,
  countEvents,
  deriveCategories,
  filterExploreEvents,
  filtersToQuery,
  isNewYearsEve,
} from '../explore-filtering';

import styles from './Explore.module.css';
import { ExploreMessage, messageButtonClass } from './ExploreMessage';

import type {
  ExploreCity,
  ExploreDateFilter,
  ExploreEvent,
  ExploreFilters,
  ExploreSort,
} from '../types/explore.types';
import type { ReactNode } from 'react';

/** Fills whole rows at 5, 4 and 2 cards across. */
const PAGE_SIZE = 20;
const ALL_CITIES = 'All cities';

export function ExploreDiscoveryClient({
  events,
  cities,
  initialFilters,
  hero,
}: {
  events: readonly ExploreEvent[];
  cities: readonly ExploreCity[];
  initialFilters: ExploreFilters;
  hero?: ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [filters, setFilters] = useState<ExploreFilters>(initialFilters);
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const { search, city, category, date, sort } = filters;

  const realCities = cities.filter((option) => option.value);
  const filteredEvents = useMemo(() => filterExploreEvents(events, filters), [events, filters]);
  const categories = useMemo(() => {
    const found = deriveCategories(events);
    // A type from the address bar stays in the list, so the control shows what is chosen.
    return category && !found.includes(category) ? [...found, category] : found;
  }, [events, category]);
  const hasNye = date === 'nye' || events.some((event) => isNewYearsEve(event.startsAt));

  const change = (next: Partial<ExploreFilters>) => {
    setFilters((current) => ({ ...current, ...next }));
    setVisibleCount(PAGE_SIZE);
  };
  // The pressed button goes away with the message, so the keyboard moves to the heading.
  const changeFromMessage = (next: Partial<ExploreFilters>) => {
    change(next);
    headingRef.current?.focus();
  };

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const query = filtersToQuery(filters);
      window.history.replaceState(null, '', query ? `${pathname}?${query}` : pathname);
    }, 150);
    return () => {
      window.clearTimeout(timer);
    };
  }, [filters, pathname]);

  const knownCity = realCities.find((option) => option.value === city);
  const cityLabel = city ? (knownCity?.label ?? cityName(city)) : ALL_CITIES;
  const noEvents = events.length === 0;
  const awayCity = !noEvents && city !== '' && !knownCity;
  const showHero = Boolean(hero) && !noEvents && !awayCity;
  const onlyCity = realCities.length === 1 ? realCities[0] : undefined;

  return (
    <div
      className={`${ui['page'] ?? ''} ${styles['page'] ?? ''} ${showHero ? (styles['glow'] ?? '') : ''}`}
    >
      {showHero ? hero : null}
      <section
        aria-labelledby="explore-results-heading"
        data-hero={showHero}
        className={styles['results']}
      >
        <div className={styles['top']}>
          <div className={styles['headline']}>
            <h1
              id="explore-results-heading"
              ref={headingRef}
              tabIndex={-1}
              className={styles['heading']}
            >
              What’s on in <span>{cityLabel}</span>
            </h1>
            <span role="status" className={styles['count']}>
              {filteredEvents.length > 0 ? countEvents(filteredEvents.length) : ''}
            </span>
          </div>

          <div role="group" aria-label="Filter events" className={styles['bar']}>
            <ExploreSelect
              label="Type"
              value={category}
              onChange={(value) => {
                change({ category: value });
              }}
            >
              <option value="">All types</option>
              {categories.map((option) => (
                <option key={option} value={option}>
                  {categoryLabel(option)}
                </option>
              ))}
            </ExploreSelect>
            <ExploreSelect
              label="Sort by"
              value={sort}
              onChange={(value) => {
                change({ sort: value as ExploreSort });
              }}
            >
              <option value="soonest">Soonest</option>
              <option value="price-low">Lowest price</option>
              <option value="newest">Latest date</option>
            </ExploreSelect>
            <ExploreSelect
              label="Date"
              value={date}
              onChange={(value) => {
                change({ date: value as ExploreDateFilter });
              }}
            >
              <option value="any">Any date</option>
              <option value="today">Today</option>
              <option value="weekend">This weekend</option>
              {hasNye ? <option value="nye">New Year’s Eve</option> : null}
            </ExploreSelect>
            <ExploreSelect
              label="City"
              value={city}
              onChange={(value) => {
                change({ city: value });
              }}
            >
              <option value="">{ALL_CITIES}</option>
              {realCities.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
              {city && !knownCity ? <option value={city}>{cityLabel}</option> : null}
            </ExploreSelect>
          </div>
        </div>

        {search.trim() ? (
          <button
            type="button"
            aria-label={`Clear search for ${search.trim()}`}
            onClick={() => {
              changeFromMessage({ search: '' });
            }}
            className={`${ui['grey'] ?? ''} ${styles['searched'] ?? ''}`}
          >
            <span>“{search.trim()}”</span>
            <Icon name="close" size={18} />
          </button>
        ) : null}

        {filteredEvents.length > 0 ? (
          <>
            <div className={styles['grid']}>
              {filteredEvents.slice(0, visibleCount).map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
            {visibleCount < filteredEvents.length ? (
              <div className={styles['more']}>
                <button
                  type="button"
                  onClick={() => {
                    setVisibleCount((count) => count + PAGE_SIZE);
                  }}
                  className={ui['grey']}
                >
                  Show more events
                </button>
              </div>
            ) : null}
          </>
        ) : noEvents ? (
          <ExploreMessage title="No events yet" text="Check back soon for new nights.">
            <button
              type="button"
              onClick={() => {
                router.refresh();
              }}
              className={messageButtonClass}
            >
              Check again
            </button>
          </ExploreMessage>
        ) : awayCity ? (
          <ExploreMessage
            title={`Not in ${cityLabel} yet`}
            text={
              onlyCity
                ? `We’re live in ${onlyCity.label} for now. More cities are on the way.`
                : 'More cities are on the way.'
            }
          >
            <button
              type="button"
              onClick={() => {
                changeFromMessage({ city: onlyCity?.value ?? '' });
              }}
              className={messageButtonClass}
            >
              {onlyCity ? `See ${onlyCity.label}` : 'See all cities'}
            </button>
          </ExploreMessage>
        ) : (
          <ExploreMessage title="No events match" text="Try another type or date.">
            <button
              type="button"
              onClick={() => {
                changeFromMessage({
                  search: '',
                  city: '',
                  category: '',
                  date: 'any',
                  sort: 'soonest',
                });
              }}
              className={messageButtonClass}
            >
              Show all events
            </button>
          </ExploreMessage>
        )}
      </section>
    </div>
  );
}

function ExploreSelect({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <div className={styles['filter']}>
      <select
        aria-label={label}
        value={value}
        onChange={(event) => {
          onChange(event.target.value);
        }}
      >
        {children}
      </select>
      <span aria-hidden="true" className={styles['arrow']}>
        <Icon name="down" />
      </span>
    </div>
  );
}
