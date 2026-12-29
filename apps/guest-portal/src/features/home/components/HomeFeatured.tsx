import { FeaturedRing } from './FeaturedRing';
import styles from './Home.module.css';

import type { ExploreEvent } from '@/features/explore/types/explore.types';

export function HomeFeatured({ events }: { readonly events: readonly ExploreEvent[] }) {
  return (
    <section
      id="featured-events"
      aria-labelledby="featured-events-heading"
      className={styles['featured']}
    >
      <p className={styles['eyebrow']}>Upcoming events</p>
      <h2 id="featured-events-heading" className={styles['featuredTitle']}>
        Featured <span>Events</span>
      </h2>
      <FeaturedRing events={events} />
    </section>
  );
}
