import { LegalView } from '@/features/info/LegalView';
import { buildPublicMetadata } from '@/lib/seo/metadata';

import type { Metadata } from 'next';

export function generateMetadata(): Metadata {
  return buildPublicMetadata({
    path: '/privacy',
    title: 'Privacy Policy',
    description: 'Privacy information for THE C1RCLE.',
    indexable: false,
  });
}

export default function PrivacyPage() {
  return <LegalView document="privacy" />;
}
