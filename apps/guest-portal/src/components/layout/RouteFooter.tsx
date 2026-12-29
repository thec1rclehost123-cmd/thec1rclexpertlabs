'use client';

import { usePathname } from 'next/navigation';

import type { ReactNode } from 'react';

export function RouteFooter({ children }: { readonly children: ReactNode }) {
  const pathname = usePathname();

  if (
    /^\/(login|signup|forgot-password|reset-password|verify-email|onboarding|checkout)(\/|$)/.test(
      pathname,
    )
  ) {
    return null;
  }

  return children;
}
