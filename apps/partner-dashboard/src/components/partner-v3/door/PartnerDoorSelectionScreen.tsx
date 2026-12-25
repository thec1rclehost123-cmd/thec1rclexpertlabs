import Link from 'next/link';

import { EmptyState } from '@c1rcle/ui';

import { EventPoster } from '@/components/partner-v3/events/EventPoster';
import { PageContainer, PageHeader, PageSection } from '@/components/partner-v3/PagePrimitives';

import styles from './door-selection.module.css';

import type { PartnerEventsData } from '@/data/partner-data-source';

export function PartnerDoorSelectionScreen({ data }: { readonly data: PartnerEventsData | null }) {
  if (!data) {
    return (
      <PageContainer>
        <PageHeader
          eyebrow="Venue Studio"
          title="Door"
          description="Choose an upcoming event to open its Door Mode."
        />
        <PageSection>
          <p role="alert">Events could not be loaded.</p>
          <Link href="/partner/venue/door">Retry</Link>
        </PageSection>
      </PageContainer>
    );
  }

  const events = data.events.filter(
    (event) => event.status === 'Live' || event.status === 'Scheduled',
  );
  return (
    <PageContainer>
      <PageHeader
        eyebrow="Venue Studio"
        title="Door"
        description="Choose a published event to open its Door Mode."
      />
      <PageSection>
        {events.length === 0 ? (
          <EmptyState
            title="No upcoming published events"
            description="Door Mode is available from an event after it is published."
          />
        ) : (
          <ul className={styles['list']} aria-label="Upcoming published events">
            {events.map((event) => {
              // Door Mode is limited to the event owner; Host events are scanned by the Host.
              const hostManaged = event.party === 'hosts';
              const eventPath = `/partner/venue/events/${encodeURIComponent(event.id)}`;
              return (
                <li key={event.id}>
                  <Link
                    href={hostManaged ? eventPath : `${eventPath}/door`}
                    className={styles['card']}
                  >
                    <span className={styles['media']}>
                      <EventPoster
                        artwork={event.artwork}
                        className={styles['poster']}
                        sizes="60px"
                      />
                      <span className={styles['dateBlock']} aria-hidden="true">
                        <span className={styles['dateDay']}>{event.dayLabel}</span>
                        <span className={styles['dateMonth']}>{event.monthLabel}</span>
                      </span>
                    </span>
                    <span className={styles['body']}>
                      <span className={styles['titleRow']}>
                        <span className={styles['title']}>{event.name}</span>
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
                      <span className={styles['meta']}>
                        <span className={styles['metaItem']}>
                          <span className={styles['metaText']}>{event.venue}</span>
                        </span>
                        <span className={styles['metaItem']}>
                          <span className={styles['metaText']}>
                            {event.dateLabel.includes(event.timeLabel)
                              ? event.dateLabel
                              : `${event.dateLabel} · ${event.timeLabel}`}
                          </span>
                        </span>
                        {hostManaged ? (
                          <span className={styles['metaItem']}>
                            <span className={styles['metaText']}>Host manages the door</span>
                          </span>
                        ) : null}
                      </span>
                    </span>
                    <span className={styles['cta']}>
                      {hostManaged ? 'View event' : 'Open Door Mode'}
                      <span aria-hidden="true">→</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </PageSection>
      {data.nextCursor ? (
        <Link
          className={styles['more']}
          href={`/partner/venue/door?cursor=${encodeURIComponent(data.nextCursor)}`}
        >
          More events
        </Link>
      ) : null}
    </PageContainer>
  );
}
