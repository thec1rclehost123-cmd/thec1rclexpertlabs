'use client';

import ui from '@/components/ui/ui.module.css';
import styles from '@/features/explore/components/Explore.module.css';
import { ExploreRetry } from '@/features/explore/components/ExploreRetry';

export default function ExploreError({ reset }: { reset: () => void }) {
  return (
    <div className={`${ui['page'] ?? ''} ${styles['page'] ?? ''}`}>
      <div className={styles['results']}>
        <h1 className={styles['heading']}>
          What’s on in <span>All cities</span>
        </h1>
        <ExploreRetry reset={reset} />
      </div>
    </div>
  );
}
