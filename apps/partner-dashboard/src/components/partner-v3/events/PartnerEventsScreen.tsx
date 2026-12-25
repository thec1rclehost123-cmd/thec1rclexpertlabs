'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';

import { AddIcon } from '@c1rcle/icons';

import styles from '@/components/partner-v3/events/events.module.css';
import { FixtureBadge } from '@/components/partner-v3/FixtureBadge';
import { PageContainer } from '@/components/partner-v3/PagePrimitives';
import { useDebouncedCallback, useDebouncedValue } from '@/lib/use-debounce';

import { EventCard } from './EventCard';
import { EventEmptyState } from './EventEmptyState';
import { EventFilterBar } from './EventFilterBar';
import { EventListRow } from './EventListRow';


import type { PartnerEventParty, PartnerEventsData } from '@/data/partner-data-source';

export type PartnerEventStatusFilter = 'all' | 'Live' | 'Draft' | 'Completed';
export type PartnerEventView = 'list' | 'grid';

export interface PartnerEventsScreenConfig {
  readonly accent: 'orange' | 'lavender';
  readonly analyticsHref: string;
  readonly createEventHref: string;
  readonly defaultParty: PartnerEventParty;
  readonly eventsBaseHref: string;
  readonly eventSectionLabel: string;
  readonly emptyDescription?: string;
  readonly partyFilterLabel: string;
  readonly showViewToggle: boolean;
  readonly slotRequestsHref: string;
  readonly hideDraftsForHostParty?: boolean;
}

export function parseEventStatus(value: string | undefined): PartnerEventStatusFilter {
  if (value === 'live') return 'Live';
  if (value === 'draft') return 'Draft';
  if (value === 'completed') return 'Completed';
  return 'all';
}

export function parseEventParty(value: string | undefined): PartnerEventParty {
  return value === 'hosts' ? 'hosts' : 'venue';
}

export function parseEventView(value: string | undefined): PartnerEventView {
  return value === 'list' ? 'list' : 'grid';
}

export function PartnerEventsScreen({
  config,
  data,
  initialSearch = '',
  initialStatus = 'all',
  initialParty,
  initialView = 'grid',
}: {
  readonly config: PartnerEventsScreenConfig;
  readonly data: PartnerEventsData;
  readonly initialSearch?: string | undefined;
  readonly initialStatus?: PartnerEventStatusFilter | undefined;
  readonly initialParty?: PartnerEventParty | undefined;
  readonly initialView?: PartnerEventView | undefined;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [query, setQuery] = useState(initialSearch);
  const [party, setParty] = useState<PartnerEventParty>(initialParty ?? config.defaultParty);
  const [status, setStatus] = useState<PartnerEventStatusFilter>(() =>
    config.hideDraftsForHostParty &&
    (initialParty ?? config.defaultParty) === 'hosts' &&
    initialStatus === 'Draft'
      ? 'all'
      : initialStatus,
  );
  const [view, setView] = useState<PartnerEventView>(initialView);
  const debouncedQuery = useDebouncedValue(query);

  const visibleEvents = useMemo(() => {
    const search = debouncedQuery.trim().toLowerCase();
    return data.events.filter((event) => {
      if (config.hideDraftsForHostParty && party === 'hosts' && event.status === 'Draft')
        return false;
      if (status !== 'all' && event.status !== status) return false;
      if (party !== event.party) return false;
      if (!search) return true;
      return `${event.name} ${event.tag} ${event.venue} ${event.host}`
        .toLowerCase()
        .includes(search);
    });
  }, [config.hideDraftsForHostParty, data.events, debouncedQuery, party, status]);

  const updateUrl = (next: {
    readonly query?: string;
    readonly status?: PartnerEventStatusFilter;
    readonly party?: PartnerEventParty;
    readonly view?: PartnerEventView;
  }) => {
    const params = new URLSearchParams();
    const nextQuery = next.query ?? query;
    const nextStatus = next.status ?? status;
    const nextParty = next.party ?? party;
    const nextView = next.view ?? view;
    if (nextQuery.trim()) params.set('search', nextQuery.trim());
    if (nextStatus !== 'all') params.set('status', nextStatus.toLowerCase());
    if (nextParty !== config.defaultParty) params.set('party', nextParty);
    if (nextView !== 'grid') params.set('view', nextView);
    const search = params.toString();
    router.replace(search ? `${pathname}?${search}` : pathname, { scroll: false });
  };

  const updateQueryUrl = useDebouncedCallback((value: string) => {
    updateUrl({ query: value });
  });
  const onQueryChange = (value: string) => {
    setQuery(value);
    updateQueryUrl(value);
  };
  const onStatusChange = (value: PartnerEventStatusFilter) => {
    setStatus(value);
    updateUrl({ status: value });
  };
  const onPartyChange = (value: PartnerEventParty) => {
    setParty(value);
    const nextStatus =
      config.hideDraftsForHostParty && value === 'hosts' && status === 'Draft' ? 'all' : status;
    setStatus(nextStatus);
    updateUrl({ party: value, status: nextStatus });
  };
  const onViewChange = (value: PartnerEventView) => {
    setView(value);
    updateUrl({ view: value });
  };

  const partyEvents = data.events.filter(
    (event) =>
      event.party === party &&
      !(config.hideDraftsForHostParty && party === 'hosts' && event.status === 'Draft'),
  );
  const liveCount = partyEvents.filter((event) => event.status === 'Live').length;
  const draftCount = partyEvents.filter((event) => event.status === 'Draft').length;
  const completedCount = partyEvents.filter((event) => event.status === 'Completed').length;
  const themeClass = config.accent === 'lavender' ? styles['hostTheme'] : '';

  return (
    <PageContainer>
      <div className={[styles['page'], themeClass].filter(Boolean).join(' ')}>
        <header className={styles['pageHeader']}>
          <h1>Events</h1>
          <div className={styles['pageHeaderActions']}>
            <Link
              className={styles['headerAction']}
              href={config.slotRequestsHref}
              aria-label={
                data.pendingRequestCount
                  ? `Slot Requests, ${String(data.pendingRequestCount)} pending`
                  : 'Slot Requests'
              }
            >
              Slot Requests
              {data.pendingRequestCount ? (
                <span className={styles['requestBadge']} aria-hidden="true">
                  {data.pendingRequestCount}
                </span>
              ) : null}
              <span aria-hidden="true">↗</span>
            </Link>
            <Link
              className={[styles['headerAction'], styles['createAction']].join(' ')}
              href={config.createEventHref}
            >
              <AddIcon size={17} aria-hidden="true" />
              Create event
            </Link>
          </div>
        </header>

        <FixtureBadge dataStatus={data.dataStatus} />

        <div className={styles['subTabs']} role="tablist" aria-label="Event views">
          <Link className={styles['subTab']} href={pathname} role="tab" aria-selected="true">
            All events
          </Link>
          <Link
            className={styles['subTab']}
            href={config.analyticsHref}
            role="tab"
            aria-selected="false"
          >
            Analytics
          </Link>
        </div>

        <EventFilterBar
          query={query}
          status={status}
          party={party}
          partyLabel={config.partyFilterLabel}
          showDrafts={!(config.hideDraftsForHostParty && party === 'hosts')}
          showViewToggle={config.showViewToggle}
          view={view}
          counts={{
            all: partyEvents.length,
            live: liveCount,
            drafts: draftCount,
            completed: completedCount,
          }}
          onQueryChange={onQueryChange}
          onStatusChange={onStatusChange}
          onPartyChange={onPartyChange}
          onViewChange={onViewChange}
        />

        {visibleEvents.length === 0 ? (
          <EventEmptyState
            description={config.emptyDescription}
            filtered={Boolean(query.trim()) || status !== 'all' || party !== 'venue'}
          />
        ) : view === 'list' ? (
          <section
            className={styles['eventTable']}
            aria-label={`${config.eventSectionLabel} events list`}
          >
            <div className={styles['eventTableHeader']}>
              <span>Event</span>
              <span>When</span>
              <span>Tickets</span>
              <span>Status</span>
              <span>Action</span>
            </div>
            {visibleEvents.map((event) => (
              <EventListRow
                key={event.id}
                event={event}
                href={`${config.eventsBaseHref}/${event.id}`}
                editHref={config.createEventHref}
                canEdit={data.dataStatus === 'fixture'}
              />
            ))}
          </section>
        ) : (
          <section
            className={styles['eventGrid']}
            aria-label={`${config.eventSectionLabel} events gallery`}
          >
            {visibleEvents.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                href={`${config.eventsBaseHref}/${event.id}`}
                editHref={config.createEventHref}
                canEdit={data.dataStatus === 'fixture'}
              />
            ))}
          </section>
        )}

        <div className={styles['srOnly']} aria-live="polite">
          {visibleEvents.length} events shown. {liveCount} live, {draftCount} drafts,{' '}
          {completedCount} completed.
        </div>
        {data.dataStatus === 'api' &&
        data.total !== undefined &&
        data.total > data.events.length ? (
          <nav aria-label="Event list pagination" className={styles['pagination']}>
            <span>
              Showing {data.events.length} of {data.total} events
            </span>
            {data.nextCursor ? (
              <Link
                href={`${pathname}?${new URLSearchParams({ cursor: data.nextCursor }).toString()}`}
              >
                Next page
              </Link>
            ) : (
              <span>End of list</span>
            )}
          </nav>
        ) : null}
      </div>
    </PageContainer>
  );
}
