import { EventCard } from '@/components/ui/EventCards';

import styles from './Home.module.css';
import { SectionTitle } from './SectionTitle';

import type { ExploreEvent } from '@/features/explore/types/explore.types';

export function HomeNights({
  id,
  start,
  accent,
  events,
}: {
  readonly id: string;
  readonly start: string;
  readonly accent: string;
  readonly events: readonly ExploreEvent[];
}) {
  if (events.length === 0) return null;
  return (
    <section aria-labelledby={id} className={styles['section']}>
      <SectionTitle
        id={id}
        start={start}
        accent={accent}
        link={{ href: '/explore', label: 'See all events' }}
      />
      <ul className={styles['nights']}>
        {events.map((event) => (
          <li key={event.id}>
            <EventCard event={event} look="night" />
          </li>
        ))}
      </ul>
    </section>
  );
}
