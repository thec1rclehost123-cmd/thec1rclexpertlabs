import {
  GuestSkeleton,
  PosterGridSkeleton,
  SkeletonBlock,
} from '@/components/loading/GuestSkeleton';
import ui from '@/components/ui/ui.module.css';

/** Stands in for any page that has no loading view of its own, so it stays general. */
export default function PageLoading() {
  return (
    <div className={ui['page']}>
      <div aria-hidden="true" className={ui['wash']} />
      <GuestSkeleton label="Loading" className={ui['wrap'] ?? ''}>
        <SkeletonBlock className="mt-6 h-11 w-3/5 max-w-md rounded-2xl min-[860px]:h-16" />
        <SkeletonBlock className="mt-4 h-5 w-2/5 max-w-60 rounded-lg" />
        <div className="mt-10">
          <PosterGridSkeleton />
        </div>
      </GuestSkeleton>
    </div>
  );
}
