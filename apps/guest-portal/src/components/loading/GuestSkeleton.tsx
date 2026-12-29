import type { ReactNode } from 'react';

export function GuestSkeleton({
  label,
  children,
  className = '',
}: {
  readonly label: string;
  readonly children: ReactNode;
  readonly className?: string;
}) {
  return (
    <div
      aria-label={label}
      aria-busy="true"
      role="status"
      className={`relative z-10 animate-pulse motion-reduce:animate-none ${className}`}
    >
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}

export function SkeletonBlock({ className = '' }: { readonly className?: string }) {
  return <div aria-hidden="true" className={`bg-white/[0.07] ${className}`} />;
}

export function PosterGridSkeleton({ count = 8 }: { readonly count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 min-[860px]:grid-cols-4 min-[860px]:gap-5">
      {Array.from({ length: count }, (_, index) => (
        <SkeletonBlock key={index} className="aspect-[3/4] rounded-[22px]" />
      ))}
    </div>
  );
}
