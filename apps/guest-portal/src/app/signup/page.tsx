import { Suspense } from 'react';

import { AuthShell } from '@/features/auth/components/AuthShell';

import { SignupClient } from './signup-client';

import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Sign Up | THE C1RCLE',
  description:
    'Create your THE C1RCLE member account to access exclusive events, tickets, and night life experiences.',
};

export default function SignupPage() {
  return (
    <Suspense fallback={<AuthShell title="You’re new here" />}>
      <SignupClient />
    </Suspense>
  );
}
