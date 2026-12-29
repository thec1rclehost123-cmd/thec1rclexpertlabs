/* eslint-disable no-restricted-syntax -- each photo hangs at its own angle */
import Image from 'next/image';

import styles from './Home.module.css';
import { LiveArea } from './LiveArea';

import type { CSSProperties } from 'react';

const photos = [2, 3, 4, 5, 1, 6, 7, 10, 11, 12];
const angles = ['1.5deg', '-1.4deg', '2.2deg', '-1.8deg', '-3deg'];
/** Each rope walks the same photos in its own order. */
const ropes = [
  { step: 1, first: 0 },
  { step: 3, first: 5 },
  { step: 7, first: 4 },
];

function Rope({ row }: { readonly row: number }) {
  const { step, first } = ropes[row] ?? { step: 1, first: 0 };
  const hung = photos.map((_, index) => ({
    photo: photos[(index * step + first) % photos.length] ?? 1,
    angle: angles[(index + row) % angles.length],
    number: `0${String((index % 5) + 1)}`,
  }));
  return (
    <LiveArea className={styles['rope']}>
      <div className={styles['ropeLine']} />
      <div className={styles['ropeTrack']} data-back={row === 1 ? '' : undefined}>
        {/* Listed twice, so the loop has no seam. */}
        {[...hung, ...hung].map((item, index) => (
          <div key={index} className={styles['hung']}>
            <div className={styles['print']} style={{ '--angle': item.angle } as CSSProperties}>
              <Image
                src={`/home/memories/photo${String(item.photo)}.webp`}
                alt=""
                width={174}
                height={220}
              />
              <span className={styles['printFoot']}>
                <span>’25</span>
                <span>{item.number}</span>
              </span>
            </div>
          </div>
        ))}
      </div>
    </LiveArea>
  );
}

export function HomeMoments() {
  return (
    <section aria-labelledby="home-moments-heading" className={styles['moments']}>
      <p>Memories</p>
      <h2 id="home-moments-heading">Moments we live for</h2>
      {ropes.map((_, row) => (
        <Rope key={row} row={row} />
      ))}
    </section>
  );
}
