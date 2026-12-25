import Link from 'next/link';

import { PageContainer, PageHeader, PageSection } from '@/components/partner-v3/PagePrimitives';

import styles from './guests-index.module.css';

import type { PartnerEventRecord, PartnerEventsData } from '@/data/partner-data-source';

function soldPercent(event: PartnerEventRecord): number | null {
  if (event.sold === null || event.capacity === null || event.capacity <= 0) return null;
  return Math.min(100, Math.round((event.sold / event.capacity) * 100));
}

export function ConnectedPartnerGuestsIndexScreen({
  data,
  studio,
}: {
  readonly data: PartnerEventsData;
  readonly studio: 'host' | 'venue';
}) {
  return (
    <PageContainer>
      <PageHeader
        eyebrow={studio === 'host' ? 'Host Studio' : 'Venue Studio'}
        title="Guests"
        description="Choose an event to view its attendee roster. Guest names stay on the event-specific roster and are not combined across your organization."
      />
      <PageSection>
        {data.events.length === 0 ? (
          <p className={styles['empty']}>No events are available for this organization.</p>
        ) : (
          <ul className={styles['grid']} aria-label="Events">
            {data.events.map((event) => {
              const percent = soldPercent(event);
              return (
                <li key={event.id}>
                  <Link
                    href={`/partner/${studio}/events/${encodeURIComponent(event.id)}/guests`}
                    className={styles['card']}
                  >
                    <span className={styles['head']}>
                      <span className={styles['dateBlock']} aria-hidden="true">
                        <span className={styles['dateDay']}>{event.dayLabel}</span>
                        <span className={styles['dateMonth']}>{event.monthLabel}</span>
                      </span>
                      <span className={styles['body']}>
                        <span className={styles['title']}>{event.name}</span>
                        <span className={styles['meta']}>
                          <span className={styles['metaText']}>{event.venue}</span>
                          <span className={styles['metaText']}>
                            {event.dateLabel.includes(event.timeLabel)
                              ? event.dateLabel
                              : `${event.dateLabel} · ${event.timeLabel}`}
                          </span>
                        </span>
                      </span>
                      <span
                        className={[
                          styles['status'],
                          event.status === 'Live' ? styles['statusLive'] : '',
                        ].join(' ')}
                      >
                        <span className={styles['statusDot']} aria-hidden="true" />
                        {event.status}
                      </span>
                    </span>

                    <span className={styles['stats']}>
                      <span className={styles['statsRow']}>
                        {event.sold === null ? (
                          <span>Ticket count unavailable</span>
                        ) : (
                          <span className={styles['statsValue']}>
                            {event.sold.toLocaleString('en-IN')}
                            <small>tickets sold</small>
                          </span>
                        )}
                        {percent !== null && event.capacity !== null ? (
                          <span>
                            {percent}% of {event.capacity.toLocaleString('en-IN')}
                          </span>
                        ) : null}
                      </span>
                      {percent !== null ? (
                        <progress
                          className={styles['bar']}
                          aria-hidden="true"
                          value={percent}
                          max={100}
                        />
                      ) : null}
                    </span>

                    <span className={styles['footer']}>
                      <span className={styles['footerNote']}>Roster &amp; check-ins</span>
                      <span className={styles['cta']}>
                        View attendees <span aria-hidden="true">→</span>
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </PageSection>
    </PageContainer>
  );
}
