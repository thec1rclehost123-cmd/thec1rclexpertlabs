import { Icon } from '@/components/ui/Icon';
import ui from '@/components/ui/ui.module.css';
import styles from '@/features/explore/components/Explore.module.css';

const FILTERS = ['All types', 'Soonest', 'Any date', 'All cities'];
const CARDS = [1, 2, 3, 4, 5];

export default function ExploreLoading() {
  const bone = styles['bone'] ?? '';
  return (
    <div
      role="status"
      aria-busy="true"
      aria-label="Loading events"
      className={`${ui['page'] ?? ''} ${styles['page'] ?? ''}`}
    >
      <span className={ui['hidden']}>Loading events</span>
      <div aria-hidden="true">
        <div className={styles['loadingHero']}>
          <div className={`${styles['loadingPoster'] ?? ''} ${bone}`} />
          <div className={styles['loadingWords']}>
            <div className={bone} />
            <div className={bone} />
            <div className={bone} />
          </div>
        </div>
        <div className={styles['results']}>
          <div className={styles['top']}>
            <p className={styles['heading']}>
              What’s on in <span>All cities</span>
            </p>
            <div className={styles['bar']}>
              {FILTERS.map((filter) => (
                <div key={filter} className={styles['filter']}>
                  <div className={styles['filterStill']}>{filter}</div>
                  <span className={styles['arrow']}>
                    <Icon name="down" />
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className={styles['grid']}>
            {CARDS.map((card) => (
              <div key={card} className={bone} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
