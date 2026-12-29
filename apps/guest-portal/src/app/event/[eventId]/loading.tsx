import { GuestSkeleton, SkeletonBlock } from '@/components/loading/GuestSkeleton';

export default function EventLoading() {
  return (
    <GuestSkeleton
      label="Loading event details"
      className="min-h-screen bg-black pb-40 min-[720px]:px-6 min-[720px]:pt-24 min-[860px]:px-8"
    >
      <div className="mx-auto min-[720px]:grid min-[720px]:grid-cols-[320px_minmax(0,1fr)] min-[720px]:justify-center min-[720px]:gap-8 min-[860px]:grid-cols-[400px_minmax(0,640px)] min-[860px]:gap-12 min-[1160px]:grid-cols-[440px_minmax(0,640px)] min-[1160px]:gap-[88px]">
        <SkeletonBlock className="h-[520px] w-full min-[720px]:h-[450px] min-[720px]:rounded-[28px] min-[860px]:h-[clamp(460px,calc(100vh-200px),640px)]" />
        <div className="space-y-5 px-4 pt-6 min-[720px]:px-0 min-[720px]:pt-5">
          <SkeletonBlock className="mx-auto h-20 max-w-xs rounded-[26px] min-[720px]:mx-0 min-[720px]:max-w-lg" />
          <SkeletonBlock className="h-14 max-w-sm rounded-2xl" />
          <SkeletonBlock className="mt-10 h-44 rounded-2xl" />
        </div>
      </div>
    </GuestSkeleton>
  );
}
