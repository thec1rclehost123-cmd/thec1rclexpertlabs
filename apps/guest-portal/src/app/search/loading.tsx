import { Icon } from '@/components/ui/Icon';
import styles from '@/features/explore/components/Search.module.css';
import { SearchCardsLoading, SearchPageFrame } from '@/features/explore/components/SearchPageFrame';

export default function SearchLoading() {
  return (
    <SearchPageFrame>
      <div aria-hidden="true" className={styles['box']}>
        <Icon name="search" />
      </div>
      <div className={styles['found']}>
        <SearchCardsLoading label="Loading events" />
      </div>
    </SearchPageFrame>
  );
}
