import { LegalView } from '@/features/info/LegalView';
import { buildPublicMetadata } from '@/lib/seo/metadata';

import type { Metadata } from 'next';

export function generateMetadata(): Metadata {
  return buildPublicMetadata({
    path: '/refunds',
    title: 'Refunds',
    description: 'How refunds work on THE C1RCLE, and what you get back if the host cancels.',
  });
}

export default function RefundsPage() {
  return <LegalView document="refunds" />;
}
