'use client';

import Image from 'next/image';
import { useState, type ReactNode } from 'react';

import { eventFacts, formatClock } from '../event-detail-format';
import { FALLBACK_CITY, FALLBACK_SUMMARY, FALLBACK_VENUE } from '../event-detail-mapping';

import styles from './EventDetailView.module.css';
import { EventIcon } from './EventIcon';
import { EventPhoto } from './EventPhoto';

import type { EventDetailFixture } from '../types/event-detail.types';
import type { EventMediaDto } from '@c1rcle/contracts';

const LONG_TEXT = 420;

function aboutText(event: EventDetailFixture): string {
  const summary = event.summary === FALLBACK_SUMMARY ? '' : event.summary.trim();
  const description = event.description.join('\n\n').trim();
  // Hosts often use the same words in both boxes.
  const opening = summary.replace(/[.!…]+$/, '').toLowerCase();
  if (!summary || description.toLowerCase().includes(opening)) return description || summary;
  return [summary, description].filter(Boolean).join('\n\n');
}

function About({ event }: { readonly event: EventDetailFixture }) {
  const [open, setOpen] = useState(false);
  const text = aboutText(event);
  const long = text.length > LONG_TEXT || text.split('\n').length > 9;
  return (
    <section>
      <h2 className={styles['heading']}>About the night</h2>
      <p
        id="about-the-night"
        className={`${styles['about'] ?? ''} ${long && !open ? (styles['aboutShort'] ?? '') : ''}`}
      >
        {text || 'The host hasn’t added any details yet.'}
      </p>
      {long ? (
        <button
          type="button"
          aria-controls="about-the-night"
          aria-expanded={open}
          className={styles['textButton']}
          onClick={() => {
            setOpen((current) => !current);
          }}
        >
          {open ? 'Show less' : 'Show more'}
          <EventIcon name="down" size={18} />
        </button>
      ) : null}
    </section>
  );
}

function Artist({ artist }: { readonly artist: EventMediaDto['spotlights'][number] }) {
  const content = (
    <>
      <EventPhoto
        src={artist.imageUrl}
        alt=""
        width={72}
        height={72}
        className={styles['artistArt']}
        fallback={
          <span aria-hidden="true" className={styles['artistArt']}>
            {artist.title.slice(0, 1).toUpperCase()}
          </span>
        }
      />
      <span className={styles['artistText']}>
        <span className={styles['artistName']}>{artist.title}</span>{' '}
        {artist.description ? (
          <span className={styles['artistNote']}>{artist.description}</span>
        ) : null}
      </span>{' '}
      {artist.startTime ? (
        <span className={styles['artistTime']}>{formatClock(artist.startTime)}</span>
      ) : null}
    </>
  );
  return artist.link ? (
    <a href={artist.link} target="_blank" rel="noopener noreferrer" className={styles['artist']}>
      {content}
      <EventIcon name="next" size={18} />
    </a>
  ) : (
    <div className={styles['artist']}>{content}</div>
  );
}

function Place({ event }: { readonly event: EventDetailFixture }) {
  const address = event.address === FALLBACK_CITY ? '' : event.address;
  const query = encodeURIComponent([event.venue, address].filter(Boolean).join(', '));
  const directions = event.mapUrl ?? `https://www.google.com/maps/dir/?api=1&destination=${query}`;
  return (
    <section>
      <h2 className={styles['heading']}>Where it is</h2>
      <EventPhoto
        src={event.venueImage}
        alt={event.venue}
        fill
        sizes="(max-width: 719px) 100vw, 640px"
        className={styles['art']}
        frame={styles['venuePhoto']}
      />
      <div className={styles['place']}>
        <div>
          <p className={styles['placeName']}>{event.venue}</p>
          {address ? <p className={styles['placeAddress']}>{address}</p> : null}
        </div>
        <a
          href={directions}
          target="_blank"
          rel="noopener noreferrer"
          className={styles['whitePill']}
        >
          Directions
        </a>
      </div>
    </section>
  );
}

export function EventSections({
  event,
  codeEntry,
}: {
  readonly event: EventDetailFixture;
  readonly codeEntry: ReactNode;
}) {
  const facts = eventFacts(event);
  const media = event.media;
  return (
    <>
      <About event={event} />
      {media?.spotlights.length ? (
        <section>
          <h2 className={styles['heading']}>Artists</h2>
          <ul className={styles['artists']}>
            {media.spotlights.map((artist) => (
              <li key={artist.id}>
                <Artist artist={artist} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {media?.gallery.length ? (
        <section>
          <h2 className={styles['heading']}>Photos</h2>
          <ul className={styles['photos']}>
            {media.gallery.map((photo) => (
              <li key={photo.url}>
                <a href={photo.url} target="_blank" rel="noopener noreferrer">
                  <Image
                    src={photo.url}
                    alt={photo.alt || `Photo from ${event.title}`}
                    width={320}
                    height={240}
                    unoptimized
                    className={styles['photo']}
                  />
                </a>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
      {media?.youtubeUrl ? (
        <section>
          <h2 className={styles['heading']}>Video</h2>
          <p className={styles['video']}>
            <a
              href={media.youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className={styles['whitePill']}
            >
              Watch on YouTube
            </a>
          </p>
        </section>
      ) : null}
      {facts.length > 0 ? (
        <section>
          <h2 className={styles['heading']}>Good to know</h2>
          <dl className={styles['facts']}>
            {facts.map((fact) => (
              <div key={fact.label} className={styles['fact']}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
          {codeEntry}
        </section>
      ) : codeEntry ? (
        <section>{codeEntry}</section>
      ) : null}
      {event.venue === FALLBACK_VENUE ? null : <Place event={event} />}
    </>
  );
}
