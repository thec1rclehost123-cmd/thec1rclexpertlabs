'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';

import { ThemedSelect } from '@/components/partner-v3/ThemedSelect';

import styles from './audience.module.css';
import { BlastComposer } from './BlastComposer';

import type { MarketingAudience } from '@c1rcle/contracts/partner-marketing';
import type { SubmitEvent } from 'react';

const money = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
export function AudienceWorkspace({
  data,
  studio,
  search = '',
  eventId = '',
  tierId = '',
  offset = 0,
}: {
  readonly data: MarketingAudience;
  readonly studio: string;
  readonly search?: string | undefined;
  readonly eventId?: string | undefined;
  readonly tierId?: string | undefined;
  readonly offset?: number;
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [composing, setComposing] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(Boolean(search || eventId || tierId));
  const [ticketSegment, setTicketSegment] = useState<'all' | 'single' | 'group'>('all');
  const router = useRouter();
  // Navigate client-side so applying filters doesn't reload the whole dashboard
  // (a full reload re-runs the auth gate and flashes "Authorizing Access").
  const [applying, startApplying] = useTransition();
  const applyFilters = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params = new URLSearchParams();
    new FormData(event.currentTarget).forEach((value, key) => {
      if (typeof value === 'string' && value.trim()) params.set(key, value.trim());
    });
    const query = params.toString();
    startApplying(() => {
      router.push(`/partner/${studio}/marketing${query ? `?${query}` : ''}`, { scroll: false });
    });
  };
  const selectVisible = useRef<HTMLInputElement>(null);
  const rows = data.rows.filter((row) => selected.has(row.id));
  const visibleRows = data.rows.filter((row) =>
    ticketSegment === 'all'
      ? true
      : ticketSegment === 'single'
        ? row.tickets === 1
        : row.tickets > 1,
  );
  const allVisibleSelected =
    visibleRows.length > 0 && visibleRows.every((row) => selected.has(row.id));
  const someVisibleSelected = visibleRows.some((row) => selected.has(row.id));
  useEffect(() => {
    if (selectVisible.current)
      selectVisible.current.indeterminate = someVisibleSelected && !allVisibleSelected;
  }, [allVisibleSelected, someVisibleSelected]);
  const toggleVisible = () => {
    setSelected((current) => {
      const next = new Set(current);
      if (allVisibleSelected) visibleRows.forEach((row) => next.delete(row.id));
      else visibleRows.forEach((row) => next.add(row.id));
      return next;
    });
  };
  const toggle = (id: string) => {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const activeEvent = eventId ? data.events.find((event) => event.id === eventId) : undefined;
  const activeTier = tierId ? data.tiers.find((tier) => tier.id === tierId) : undefined;
  const hasActiveFilters = Boolean(search || eventId || tierId);
  const holderLabel = data.total === 1 ? 'ticket holder' : 'ticket holders';
  const clearFiltersHref = `/partner/${studio}/marketing`;
  const nextQuery = new URLSearchParams({
    search,
    eventId,
    tierId,
    offset: String(data.nextOffset ?? 0),
  });
  return (
    <main className={styles['workspace']}>
      <header className={styles['pageHeader']}>
        <div>
          <h1>Marketing</h1>
          <p>Reach the current ticket holders for your events.</p>
        </div>
        <button
          className={styles['primary']}
          type="button"
          disabled={!selected.size}
          onClick={() => {
            setComposing(true);
          }}
        >
          Compose message
        </button>
      </header>
      <form
        className={styles['filters']}
        method="get"
        action={`/partner/${studio}/marketing`}
        aria-busy={applying}
        onSubmit={applyFilters}
      >
        <label className={styles['search']}>
          <span>Search attendees by name</span>
          <input
            name="search"
            key={search}
            defaultValue={search}
            placeholder="Search attendees by name…"
            maxLength={120}
          />
        </label>
        <button
          className={styles['filterToggle']}
          type="button"
          aria-expanded={filtersOpen}
          aria-controls="marketing-audience-filters"
          onClick={() => {
            setFiltersOpen((open) => !open);
          }}
        >
          Filters{eventId || tierId ? ' · Active' : ''}
        </button>
        {filtersOpen ? (
          <div className={styles['filterOptions']} id="marketing-audience-filters">
            <label>
              <span>Event</span>
              <ThemedSelect
                name="eventId"
                className=""
                defaultValue={eventId}
                options={[
                  { value: '', label: 'All events' },
                  ...data.events.map((event) => ({ value: event.id, label: event.name })),
                ]}
              />
            </label>
            <label>
              <span>Ticket type</span>
              <ThemedSelect
                name="tierId"
                className=""
                defaultValue={tierId}
                options={[
                  { value: '', label: 'All ticket types' },
                  ...data.tiers
                    .filter((tier) => !eventId || tier.eventId === eventId)
                    .map((tier) => ({
                      value: tier.id,
                      label: eventId
                        ? tier.name
                        : `${tier.name} · ${data.events.find((e) => e.id === tier.eventId)?.name ?? ''}`,
                    })),
                ]}
              />
            </label>
            <button
              className={styles['applyFilters']}
              type="submit"
              disabled={applying}
              data-pending={applying || undefined}
            >
              {applying ? (
                <>
                  <span className={styles['spinner']} aria-hidden="true" />
                  Applying…
                </>
              ) : (
                'Apply filters'
              )}
            </button>
            <span className={styles['srOnly']} role="status" aria-live="polite">
              {applying ? 'Applying filters, loading attendees…' : ''}
            </span>
          </div>
        ) : null}
      </form>
      <section className={styles['resultBar']} aria-label="Filter results">
        <p role="status">
          {hasActiveFilters ? (
            <>
              Showing <strong>{data.total}</strong> current {holderLabel} for
            </>
          ) : (
            <>
              Showing all <strong>{data.total}</strong> current {holderLabel} across your events
            </>
          )}
        </p>
        {hasActiveFilters ? (
          <ul className={styles['activeFilters']}>
            {activeEvent || eventId ? (
              <li>
                <span>Event</span>
                {activeEvent?.name ?? 'Selected event'}
              </li>
            ) : null}
            {activeTier || tierId ? (
              <li>
                <span>Ticket</span>
                {activeTier?.name ?? 'Selected ticket type'}
              </li>
            ) : null}
            {search ? (
              <li>
                <span>Name</span>“{search}”
              </li>
            ) : null}
          </ul>
        ) : null}
        {hasActiveFilters ? (
          <Link className={styles['clearFilters']} href={clearFiltersHref} scroll={false}>
            Clear filters
          </Link>
        ) : null}
      </section>
      <nav className={styles['segments']} aria-label="Ticket count filter">
        {(
          [
            ['all', 'All', data.rows.length],
            ['single', '1 ticket', data.rows.filter((row) => row.tickets === 1).length],
            ['group', 'Group bookings', data.rows.filter((row) => row.tickets > 1).length],
          ] as const
        ).map(([value, label, count]) => (
          <button
            key={value}
            type="button"
            aria-pressed={ticketSegment === value}
            onClick={() => {
              setTicketSegment(value);
            }}
          >
            {label}
            <span>{count}</span>
          </button>
        ))}
      </nav>
      <div className={styles['selection']}>
        <span>
          {selected.size ? (
            <>
              <strong>{selected.size} selected</strong> to message
            </>
          ) : (
            'Select attendees below to send them a message'
          )}
        </span>
        <div>
          <button type="button" disabled={!visibleRows.length} onClick={toggleVisible}>
            {allVisibleSelected ? 'Deselect visible' : 'Select all visible'}
          </button>
          <button
            type="button"
            disabled={!selected.size}
            onClick={() => {
              setSelected(new Set());
            }}
          >
            Clear
          </button>
        </div>
      </div>
      <p className={styles['dataNote']}>
        <span aria-hidden="true">i</span>
        Only names and purchase totals are shown here. Phone, email, and demographic details are not
        available. &ldquo;Select all visible&rdquo; selects attendees on this page only.
      </p>
      <div className={styles['tableWrap']}>
        <table aria-label="Current event ticket holders">
          <thead>
            <tr>
              <th scope="col" className={styles['selectColumn']}>
                <input
                  ref={selectVisible}
                  type="checkbox"
                  aria-label="Select all visible attendees"
                  checked={allVisibleSelected}
                  onChange={toggleVisible}
                  disabled={!visibleRows.length}
                />
              </th>
              <th scope="col">Attendee</th>
              <th scope="col">Event</th>
              <th scope="col">Tickets</th>
              <th scope="col">Spend</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row, index) => (
              <tr key={row.id} data-selected={selected.has(row.id)}>
                <td className={styles['selectColumn']}>
                  <input
                    type="checkbox"
                    aria-label={`Select ${row.name} for ${row.eventName}`}
                    checked={selected.has(row.id)}
                    onChange={() => {
                      toggle(row.id);
                    }}
                  />
                </td>
                <th scope="row">
                  <span
                    className={[
                      styles['avatar'],
                      styles[`avatar${String(index % 6)}`] ?? styles['avatar0'],
                    ].join(' ')}
                    aria-hidden="true"
                  >
                    {initials(row.name)}
                  </span>
                  <span className={styles['attendeeName']}>{row.name}</span>
                </th>
                <td>{row.eventName}</td>
                <td>{row.tickets}</td>
                <td>{money.format(row.totalSpendPaise / 100)}</td>
                <td>
                  <span className={styles['holderStatus']}>Current holder</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!visibleRows.length ? (
          <div className={styles['empty']}>
            <strong>
              {hasActiveFilters
                ? 'No ticket holders match these filters'
                : 'No current ticket holders yet'}
            </strong>
            <p>
              {hasActiveFilters
                ? ticketSegment !== 'all' && data.rows.length
                  ? 'Try the “All” tab, or change the event or ticket type above.'
                  : 'Try a different event or ticket type, or clear the filters to see everyone.'
                : 'Attendees appear here once people buy tickets to your events.'}
            </p>
            {hasActiveFilters ? (
              <Link className={styles['clearFilters']} href={clearFiltersHref} scroll={false}>
                Clear filters
              </Link>
            ) : null}
          </div>
        ) : null}
      </div>
      <div className={styles['pagination']}>
        {ticketSegment === 'all' ? (
          <span>
            {data.rows.length ? offset + 1 : 0}–{offset + data.rows.length} of {data.total}
          </span>
        ) : (
          <span>
            {visibleRows.length} visible in this ticket-count segment · {data.total} total matching
            attendees
          </span>
        )}
        {offset > 0 ? (
          <Link
            href={`${clearFiltersHref}?${new URLSearchParams({ search, eventId, tierId, offset: String(Math.max(0, offset - 50)) })}`}
          >
            Previous page
          </Link>
        ) : null}
        {data.nextOffset !== null ? <Link href={`${clearFiltersHref}?${nextQuery}`}>Next page</Link> : null}
      </div>
      {composing ? (
        <BlastComposer
          audience={rows}
          audienceContext={data.tiers.find((tier) => tier.id === tierId)?.name}
          onRemoveRecipient={toggle}
          onClose={() => {
            setComposing(false);
          }}
        />
      ) : null}
    </main>
  );
}

function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] ?? '')
    .join('')
    .toUpperCase();
}
