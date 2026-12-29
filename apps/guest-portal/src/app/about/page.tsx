import Image from 'next/image';
import Link from 'next/link';

import { Icon } from '@/components/ui/Icon';
import ui from '@/components/ui/ui.module.css';
import { buildPublicMetadata } from '@/lib/seo/metadata';

import styles from './about.module.css';

import type { Metadata } from 'next';

export function generateMetadata(): Metadata {
  return buildPublicMetadata({
    path: '/about',
    title: 'About',
    description: 'About THE C1RCLE — Discover Life Offline.',
    indexable: false,
  });
}

const photos = [
  { src: '/info/about-disco.webp', alt: 'Dancers under a disco ball' },
  { src: '/info/about-basement.webp', alt: 'A red-lit room with a DJ and green lasers' },
  { src: '/info/about-gold.webp', alt: 'A gold-lit club with a DJ on stage' },
];

const links = [
  { title: 'Going out', text: 'See what’s on this week.', href: '/explore' },
  {
    title: 'Hosts and venues',
    text: 'Meet the people and rooms behind the nights.',
    href: '/hosts',
  },
  {
    title: 'Talk to us',
    text: 'Questions, press, or a night you want to host.',
    href: '/help?topic=other',
  },
];

export default function AboutPage() {
  return (
    <div className={ui['page']}>
      <section className={styles['top']}>
        <Image
          src="/info/about-crowd.webp"
          alt="A packed dance floor under stage lights"
          fill
          sizes="100vw"
          preload
        />
        <div aria-hidden="true" className={styles['shade']} />
        <h1 className={styles['heading']}>
          Discover
          <br />
          life offline
        </h1>
      </section>
      <div className={styles['wrap']}>
        <section className={styles['intro']}>
          <h2>
            THE C1RCLE is where Pune finds its nights out, books them and gets through the door.
          </h2>
          <p>
            Hosts and venues put their nights here. You pick one, bring your people and show a code
            when you arrive. After that, put your phone away.
          </p>
        </section>
        <div className={styles['photos']}>
          {photos.map((photo) => (
            <div key={photo.src} className={styles['photo']}>
              <Image
                src={photo.src}
                alt={photo.alt}
                fill
                sizes="(min-width: 1296px) 460px, (min-width: 860px) 38vw, 100vw"
              />
            </div>
          ))}
        </div>
        <section className={styles['links']}>
          <h2 className={ui['hidden']}>Where to go next</h2>
          {links.map((link) => (
            <Link key={link.href} href={link.href} className={styles['link']}>
              <span className={styles['linkTitle']}>{link.title}</span>
              <span className={styles['linkText']}>{link.text}</span>
              <Icon name="next" />
            </Link>
          ))}
        </section>
      </div>
    </div>
  );
}
