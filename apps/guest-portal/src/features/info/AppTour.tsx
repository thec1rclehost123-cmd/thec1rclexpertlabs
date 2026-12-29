'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';

import styles from './AppTour.module.css';

/** Scroll distances, in screen heights: first the opening words leave, then each screen gets its turn. */
const OPENING = 0.8;
const PER_SCREEN = 0.7;

const screens = [
  {
    tag: 'Explore',
    title: 'Find live events',
    text: 'This weekend in Pune, starting with your scene.',
    image: '/info/app-explore.webp',
  },
  {
    tag: 'Event',
    title: 'See every detail',
    text: 'Who’s playing, who’s going, what to wear.',
    image: '/info/app-event.webp',
  },
  {
    tag: 'Map',
    title: 'Discover your city',
    text: 'Every night, pinned to the street it’s on.',
    image: '/info/app-map.webp',
  },
  {
    tag: 'Tickets',
    title: 'Choose your entry',
    text: 'Come alone, as a couple, or take a table.',
    image: '/info/app-tiers.webp',
  },
  {
    tag: 'People',
    title: 'Meet your people',
    text: 'Know who you’ll find on the floor.',
    image: '/info/app-people.webp',
  },
  {
    tag: 'Wallet',
    title: 'Keep tickets private',
    text: 'Yours until you send one to a friend.',
    image: '/info/app-wallet.webp',
  },
] as const;
const LAST = screens.length - 1;

const clamp = (value: number, max = 1) => Math.max(0, Math.min(max, value));
const ease = (value: number) => value * value * (3 - 2 * value);

function prefersStill() {
  return (
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

/** How many stage heights of the tour have been scrolled. */
function scrolled(tour: HTMLElement, stage: HTMLElement) {
  const box = stage.getBoundingClientRect();
  return box.height ? (box.top - tour.getBoundingClientRect().top) / box.height : 0;
}

/**
 * The phone stays put while the page scrolls, and its screen slides on. Scrolling only writes three
 * numbers on the stage (--a opening gone, --s which screen, --p whole tour); the CSS does the rest.
 */
export function AppTour() {
  const tour = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  useEffect(() => {
    let frame = 0;
    const draw = () => {
      frame = 0;
      if (!tour.current || !stage.current) return;
      const distance = scrolled(tour.current, stage.current);
      const position = clamp((distance - OPENING) / PER_SCREEN, LAST);
      const step = Math.floor(position);
      // Each screen rests for a moment before the next one slides in.
      const screen = prefersStill()
        ? Math.round(position)
        : Math.min(LAST, step + ease(clamp((position - step - 0.45) / 0.55)));
      const whole = clamp((distance - OPENING / 2) / (OPENING / 2 + PER_SCREEN * LAST));
      stage.current.style.setProperty('--a', ease(clamp(distance / OPENING)).toFixed(4));
      stage.current.style.setProperty('--s', screen.toFixed(4));
      stage.current.style.setProperty('--p', whole.toFixed(4));
      setActive(Math.round(screen));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(draw);
    };
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
    };
  }, []);

  function show(index: number) {
    if (!tour.current || !stage.current) return;
    const target = OPENING + PER_SCREEN * (index + 0.1);
    window.scrollBy({
      top: (target - scrolled(tour.current, stage.current)) * stage.current.offsetHeight,
      behavior: prefersStill() ? 'auto' : 'smooth',
    });
  }

  return (
    <section ref={tour} aria-label="The C1RCLE app" className={styles['tour']}>
      <div ref={stage} className={styles['stage']}>
        <div aria-hidden="true" className={styles['glow']}>
          {screens.map((screen) => (
            <i key={screen.tag} />
          ))}
        </div>
        <svg aria-hidden="true" viewBox="0 0 100 100" className={styles['ring']}>
          <circle cx="50" cy="50" r="50" />
          <circle cx="50" cy="50" r="50" pathLength="1" className={styles['ringOn']} />
        </svg>
        <div aria-hidden="true" className={styles['bigWords']}>
          <span>VIBE</span>
          <span>CONNECT</span>
          <span>EXPERIENCE</span>
        </div>
        <div className={styles['opening']}>
          <p className={styles['tag']}>Discover life offline</p>
          <h1>
            The C1RCLE <span>app</span>
          </h1>
          <p className={styles['openingText']}>
            Your direct key to curated nightlife, exclusive rooms, and instant guestlist entry.
          </p>
        </div>
        <div aria-hidden="true" className={styles['phone']}>
          <span className={styles['button']} />
          <span className={styles['button']} />
          <span className={styles['button']} />
          <span className={styles['button']} />
          <div className={styles['screen']}>
            <div className={styles['reel']}>
              {screens.map((screen, index) => (
                <Image
                  key={screen.tag}
                  src={screen.image}
                  alt=""
                  width={720}
                  height={1558}
                  sizes="340px"
                  preload={index === 0}
                  loading={index === 0 ? undefined : 'eager'}
                />
              ))}
            </div>
            <span className={styles['island']} />
            <span className={styles['statusBar']}>
              <span>9:41</span>
              <svg viewBox="0 0 76 14" fill="#fff">
                <rect x="0" y="9" width="3" height="5" rx="1" />
                <rect x="5" y="6.500" width="3" height="7.500" rx="1" />
                <rect x="10" y="3.500" width="3" height="10.500" rx="1" />
                <rect x="15" y="0" width="3" height="14" rx="1" />
                <path d="M34 13.500l-3-3.200a4.300 4.300 0 0 1 6 0zM28.600 7.800a7.700 7.700 0 0 1 10.800 0l-1.500 1.600a5.500 5.500 0 0 0-7.800 0zM25.900 5a11.500 11.500 0 0 1 16.200 0l-1.500 1.600a9.300 9.300 0 0 0-13.200 0z" />
                <rect
                  x="48.500"
                  y=".5"
                  width="23"
                  height="13"
                  rx="4"
                  fill="none"
                  stroke="#fff"
                  strokeOpacity=".45"
                />
                <rect x="50.500" y="2.500" width="19" height="9" rx="2.300" />
                <rect x="73" y="4.500" width="2" height="5" rx="1" opacity=".5" />
              </svg>
            </span>
          </div>
        </div>
        <div>
          {screens.map((screen) => (
            <div key={screen.tag} className={styles['step']}>
              <p className={styles['tag']}>{screen.tag}</p>
              <h2>{screen.title}</h2>
              <p className={styles['stepText']}>{screen.text}</p>
            </div>
          ))}
        </div>
        <div role="group" aria-label="Screens" className={styles['dots']}>
          {screens.map((screen, index) => (
            <button
              key={screen.tag}
              type="button"
              aria-label={`Jump to ${screen.title}`}
              aria-current={index === active}
              onClick={() => {
                show(index);
              }}
            >
              <i />
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
