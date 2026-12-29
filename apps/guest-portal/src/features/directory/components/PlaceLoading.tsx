import { GuestSkeleton, SkeletonBlock } from '@/components/loading/GuestSkeleton';

/** Grey shapes where the venue or host will be. */
export function PlaceLoading() {
  return (
    <GuestSkeleton label="Loading" className="min-h-screen bg-black pb-28">
      <div className="mx-auto max-w-[1296px] px-4 pt-[340px] min-[860px]:px-12 min-[860px]:pt-[300px]">
        <SkeletonBlock className="h-12 max-w-[300px] rounded-2xl min-[860px]:h-24 min-[860px]:max-w-[620px]" />
        <SkeletonBlock className="mt-5 h-7 max-w-[240px] rounded-xl min-[860px]:max-w-[440px]" />
        <SkeletonBlock className="mt-7 h-[60px] w-[200px] rounded-full" />
        <SkeletonBlock className="mt-16 h-8 w-40 rounded-xl" />
        <div className="mt-6 grid gap-[18px] min-[1160px]:grid-cols-2">
          <SkeletonBlock className="h-[148px] rounded-[26px] min-[860px]:h-[212px]" />
          <SkeletonBlock className="h-[148px] rounded-[26px] min-[860px]:h-[212px]" />
        </div>
      </div>
    </GuestSkeleton>
  );
}

/** Grey shapes where the list of venues will be. */
export function DirectoryLoading() {
  return (
    <GuestSkeleton label="Loading venues" className="min-h-screen bg-black pb-28">
      <div className="mx-auto flex max-w-[1296px] flex-col items-center px-4 pt-[120px] min-[860px]:px-12 min-[860px]:pt-44">
        <SkeletonBlock className="h-[74px] w-full max-w-[320px] rounded-2xl min-[860px]:h-40 min-[860px]:max-w-[700px]" />
        <SkeletonBlock className="mt-5 h-6 w-full max-w-[280px] rounded-xl min-[860px]:max-w-[450px]" />
        <SkeletonBlock className="mt-6 h-14 w-[244px] rounded-full min-[860px]:h-16 min-[860px]:w-[280px]" />
        <SkeletonBlock className="mt-5 h-14 w-full max-w-[1000px] rounded-full min-[860px]:mt-8 min-[860px]:h-[60px]" />
        <div className="mt-24 grid w-full gap-3 min-[600px]:grid-cols-2 min-[860px]:gap-4 min-[1160px]:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <SkeletonBlock key={index} className="h-[184px] rounded-[26px] min-[860px]:h-[290px]" />
          ))}
        </div>
      </div>
    </GuestSkeleton>
  );
}
