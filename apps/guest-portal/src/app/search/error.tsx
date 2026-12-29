'use client';

import { ExploreRetry } from '@/features/explore/components/ExploreRetry';
import { SearchPageFrame } from '@/features/explore/components/SearchPageFrame';

export default function SearchError({ reset }: { reset: () => void }) {
  return (
    <SearchPageFrame>
      <ExploreRetry reset={reset} />
    </SearchPageFrame>
  );
}
