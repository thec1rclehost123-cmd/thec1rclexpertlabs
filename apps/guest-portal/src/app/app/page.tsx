import Image from 'next/image';

import ui from '@/components/ui/ui.module.css';
import { AppTour } from '@/features/info/AppTour';
import { buildPublicMetadata } from '@/lib/seo/metadata';

import styles from './app.module.css';

import type { Metadata } from 'next';
import type { ReactNode } from 'react';

export function generateMetadata(): Metadata {
  return buildPublicMetadata({
    path: '/app',
    title: 'THE C1RCLE App',
    description: 'Discover how THE C1RCLE helps members find events, guest lists, and experiences.',
  });
}

export default function AppPage() {
  return (
    <div className={`${ui['page'] ?? ''} ${styles['root'] ?? ''}`}>
      <AppTour />
      <section className={styles['end']}>
        <h2>Discover events, book your entry, and keep your tickets together.</h2>
        {/* No store listing yet. When there is one, make each badge a link to it. */}
        <div className={styles['stores']}>
          <Store name="App Store">
            <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="#fff">
              <path d="M16.700 12.700c0-2.300 1.900-3.400 2-3.500-1.100-1.600-2.800-1.800-3.400-1.800-1.400-.1-2.800.9-3.500.9s-1.800-.9-3-.8c-1.500 0-3 .9-3.800 2.300-1.600 2.800-.4 7 1.200 9.300.8 1.100 1.700 2.400 2.900 2.300 1.200 0 1.600-.7 3-.7s1.800.7 3 .7c1.300 0 2.100-1.100 2.800-2.200.9-1.300 1.300-2.500 1.300-2.600-.1 0-2.500-1-2.500-3.900zM14.400 5.900c.6-.8 1.100-1.900 1-2.900-.9 0-2 .6-2.700 1.400-.6.700-1.100 1.800-1 2.800 1 .1 2.100-.5 2.700-1.300z" />
            </svg>
          </Store>
          <Store name="Google Play">
            <svg aria-hidden="true" width="26" height="26" viewBox="0 0 24 24">
              <path fill="#34A853" d="M4 2.600v18.800L13.200 12z" />
              <path
                fill="#FBBC04"
                d="M16.500 8.600L13.200 12l3.300 3.400 4-2.300c.9-.5.9-1.700 0-2.200z"
              />
              <path fill="#EA4335" d="M4 21.400c.3.300.8.300 1.300 0l11.200-6-3.300-3.400z" />
              <path fill="#4285F4" d="M4 2.600c.3-.3.8-.3 1.300 0l11.200 6-3.300 3.400z" />
            </svg>
          </Store>
        </div>
      </section>
      <section aria-label="Life inside THE C1RCLE" className={styles['inside']}>
        <Image
          src="/info/app-crowd.webp"
          alt="A packed floor in front of the DJ booth under red light"
          fill
          sizes="100vw"
        />
      </section>
    </div>
  );
}

function Store({ name, children }: { readonly name: string; readonly children: ReactNode }) {
  return (
    <p className={styles['store']}>
      {children}
      <span>
        <span className={styles['storeName']}>{name}</span>
        <span className={styles['storeSoon']}>Coming soon</span>
      </span>
    </p>
  );
}
