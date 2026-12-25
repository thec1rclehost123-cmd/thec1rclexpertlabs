'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { EmptyState } from '@/components/partner-v3/States';
import { getStudioConfig, isStudioRole } from '@/studios/studio-config';

export default function StudioNotFound() {
  const pathname = usePathname();
  const segment = pathname.split('/')[2] ?? '';
  const studio = isStudioRole(segment) ? segment : null;
  const homeHref = studio ? `/partner/${studio}/overview` : '/partner';
  const homeLabel = studio ? `Back to ${getStudioConfig(studio).label}` : 'Back to Partner';

  return (
    <EmptyState
      title="404 · Page not found"
      description={`“${pathname || '/'}” does not exist or has moved. Check the address or use the navigation to continue.`}
      action={<Link href={homeHref}>{homeLabel}</Link>}
    />
  );
}
