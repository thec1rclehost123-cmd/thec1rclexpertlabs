'use client';

import { usePathname } from 'next/navigation';

import type { ReactNode } from 'react';

/** The design pages bring their own header, menus and footer. */
export function SiteChrome({ children }: { readonly children: ReactNode }) {
  const pathname = usePathname();
  return pathname === '/design' || pathname.startsWith('/design/') ? null : children;
}
