import Link from 'next/link';

import ui from '@/components/ui/ui.module.css';

import styles from './Home.module.css';
import { TryAgainButton } from './TryAgainButton';

/** Stands where the ring would be when there are no nights to show. */
export function HomeNotice({ kind }: { readonly kind: 'empty' | 'unavailable' }) {
  const down = kind === 'unavailable';
  return (
    <section aria-labelledby="home-notice-heading" className={styles['featured']}>
      <p className={styles['eyebrow']}>Upcoming events</p>
      <div role={down ? 'status' : undefined} className={styles['notice']}>
        <h2 id="home-notice-heading">
          {down ? 'We can’t show events right now' : 'No nights up yet'}
        </h2>
        <p>
          {down
            ? 'It’s on our side, not yours. Try again in a moment.'
            : 'New nights show here as soon as a host puts one up.'}
        </p>
        <div className={styles['noticeLinks']}>
          {down ? <TryAgainButton /> : null}
          <Link href="/explore" className={down ? ui['grey'] : ui['pill']}>
            Explore events
          </Link>
        </div>
      </div>
    </section>
  );
}
