import Image from 'next/image';
import Link from 'next/link';

import { HeroFilm } from './HeroFilm';
import styles from './Home.module.css';

export function HomeHero() {
  return (
    <section id="tonight" aria-labelledby="home-hero-heading" className={styles['hero']}>
      <Image
        src="/home/video/hero-still.webp"
        alt=""
        fill
        preload
        sizes="100vw"
        className={styles['film']}
      />
      <HeroFilm />
      <div aria-hidden="true" className={styles['heroShade']} />
      <div className={styles['heroText']}>
        <h1 id="home-hero-heading" className={styles['brand']}>
          THE C1RCLE
        </h1>
        <p>
          Discover the right nights, book entry, run guestlists, track promoters, and move people
          from online hype to real doors.
        </p>
        <div className={styles['heroLinks']}>
          <Link href="/explore" className={styles['enter']}>
            Enter the C1RCLE
          </Link>
          <Link href="/app" className={styles['seeApp']}>
            See the app
          </Link>
        </div>
      </div>
    </section>
  );
}
