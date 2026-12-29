'use client';

import { useEffect, useRef, type ReactNode } from 'react';

/** Carries data-on while it is on screen, so nothing moves that nobody can see. */
export function LiveArea({
  className,
  children,
}: {
  readonly className: string | undefined;
  readonly children: ReactNode;
}) {
  const areaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const area = areaRef.current;
    if (!area || typeof IntersectionObserver !== 'function') return;
    const observer = new IntersectionObserver((entries) => {
      area.toggleAttribute('data-on', entries.at(-1)?.isIntersecting ?? false);
    });
    observer.observe(area);
    return () => {
      observer.disconnect();
    };
  }, []);

  return (
    <div ref={areaRef} aria-hidden="true" className={className}>
      {children}
    </div>
  );
}
