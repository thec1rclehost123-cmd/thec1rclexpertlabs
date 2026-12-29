/* eslint-disable no-restricted-syntax -- each poster has its own place on the spiral */
import Image from 'next/image';
import Link from 'next/link';

import styles from './Home.module.css';
import { LiveArea } from './LiveArea';

import type { CSSProperties } from 'react';

const posters = [
  'eclipse',
  'house-of-afro',
  'midnight-club',
  'no-signal',
  'aqua-sundays',
  'neon-district',
  'red-room',
];

/** 24 posters to a turn, each turn 1.56 times wider than the last. */
const spiral = Array.from({ length: 88 }, (_, index) => {
  const radius = 195 * 1.56 ** (index / 24);
  return {
    src: `/home/featured-drops/${posters[index % posters.length] ?? 'eclipse'}.webp`,
    place: {
      '--angle': `${String(32 + index * 15)}deg`,
      '--radius': `${String(Math.round(radius))}px`,
      '--size': `${String(Math.round(radius * 0.14 + 4))}px`,
    } as CSSProperties,
  };
});

export function HomeGetApp() {
  return (
    <section aria-labelledby="home-get-app-heading" className={styles['app']}>
      <LiveArea className={styles['spiral']}>
        <div className={styles['spin']}>
          {spiral.map(({ src, place }, index) => (
            <Image key={index} src={src} alt="" width={160} height={160} style={place} />
          ))}
        </div>
      </LiveArea>
      <div className={styles['getApp']}>
        <h2 id="home-get-app-heading">
          <Link href="/app">Get the app</Link>
        </h2>
        <p>
          Your next great night
          <br />
          starts with THE C1RCLE.
        </p>
      </div>
    </section>
  );
}
