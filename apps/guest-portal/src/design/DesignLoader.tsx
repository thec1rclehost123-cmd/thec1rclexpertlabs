'use client';

import dynamic from 'next/dynamic';

/** Sample dates depend on today, so the design draws in the browser only. */
export const DesignLoader = dynamic(
  () => import('./DesignApp').then((module) => module.DesignApp),
  {
    ssr: false,
  },
);
