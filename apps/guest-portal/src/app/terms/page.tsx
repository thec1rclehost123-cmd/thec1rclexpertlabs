import { LegalView } from '@/features/info/LegalView';
import { buildPublicMetadata } from '@/lib/seo/metadata';

import type { Metadata } from 'next';

export function generateMetadata(): Metadata {
  return buildPublicMetadata({
    path: '/terms',
    title: 'Terms of Service',
    description: 'Terms information for THE C1RCLE.',
    indexable: false,
  });
}

export default function TermsPage() {
  return <LegalView document="terms" />;
}
