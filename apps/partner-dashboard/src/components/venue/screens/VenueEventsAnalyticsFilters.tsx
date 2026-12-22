'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';

import { CalendarIcon, ExportIcon } from '@c1rcle/icons';

import { ThemedSelect } from '@/components/partner-v3/ThemedSelect';

import { EVENTS } from '../venue-events-model';

import styles from './VenueEventsAnalytics.module.css';

export function VenueEventsAnalyticsFilters({
  rows,
}: {
  readonly rows: readonly { readonly label: string; readonly value: string }[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const updateRange = (value: string) => {
    const next = new URLSearchParams(searchParams.toString());
    if (value === '7d') next.delete('range');
    else next.set('range', value);
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
  };

  const updateEvent = (value: string) => {
    const next = new URLSearchParams(searchParams.toString());
    if (value === 'all') next.delete('event');
    else next.set('event', value);
    const query = next.toString();
    router.replace(query ? `${pathname}?${query}` : pathname);
  };

  const exportSummary = () => {
    const csv = [
      'Metric,Value',
      ...rows.map((row) => `${JSON.stringify(row.label)},${JSON.stringify(row.value)}`),
    ].join('\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'venue-events-analytics.csv';
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={styles['analyticsFilters']}>
      <label htmlFor="venue-analytics-event-filter">
        <span className={styles['srOnly']}>Event filter</span>
        <ThemedSelect
          id="venue-analytics-event-filter"
          className=""
          aria-label="Event filter"
          value={searchParams.get('event') ?? 'all'}
          onChange={(next) => {
            updateEvent(next);
          }}
          options={[
            { value: 'all', label: 'All events' },
            ...EVENTS.map((event) => ({ value: event.id, label: event.name })),
          ]}
        />
      </label>
      <label htmlFor="venue-analytics-date-range">
        <CalendarIcon size={19} aria-hidden="true" />
        <span className={styles['srOnly']}>Date range</span>
        <ThemedSelect
          id="venue-analytics-date-range"
          className=""
          value={searchParams.get('range') ?? '7d'}
          onChange={(next) => {
            updateRange(next);
          }}
          options={[
            { value: '7d', label: 'Last 7 days' },
            { value: '30d', label: 'Last 30 days — unavailable', disabled: true },
            { value: '90d', label: 'Last 90 days — unavailable', disabled: true },
          ]}
        />
      </label>
      <button type="button" onClick={exportSummary}>
        <ExportIcon size={19} aria-hidden="true" />
        Export
      </button>
    </div>
  );
}
