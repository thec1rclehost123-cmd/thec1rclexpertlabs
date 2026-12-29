'use client';

import { useEffect, useRef } from 'react';

import styles from './Home.module.css';

/** Loads and plays only while it is in view. Until then, and with reduced motion, the still behind it shows. */
export function HeroFilm() {
  const filmRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const film = filmRef.current;
    if (
      !film ||
      typeof IntersectionObserver !== 'function' ||
      typeof window.matchMedia !== 'function'
    )
      return;
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let inView = false;
    // Browsers only start a video by themselves when it was muted in script.
    film.muted = true;
    const sync = () => {
      if (inView && !motion.matches) void film.play().catch(() => undefined);
      else film.pause();
    };
    const observer = new IntersectionObserver((entries) => {
      inView = entries.at(-1)?.isIntersecting ?? false;
      sync();
    });
    observer.observe(film);
    motion.addEventListener('change', sync);
    return () => {
      observer.disconnect();
      motion.removeEventListener('change', sync);
    };
  }, []);

  return (
    <video
      ref={filmRef}
      src="/home/video/hero.mp4"
      muted
      loop
      playsInline
      preload="none"
      aria-hidden="true"
      tabIndex={-1}
      className={styles['film']}
    />
  );
}
