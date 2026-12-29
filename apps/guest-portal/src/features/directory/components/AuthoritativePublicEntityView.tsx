import { Breadcrumbs } from '@/components/seo/Breadcrumbs';
import ui from '@/components/ui/ui.module.css';

import { cityOf, posterOf, sharedCity, venueWhere, venueWords } from '../place-format';

import { CopyLinkButton } from './CopyLinkButton';
import styles from './Place.module.css';
import { PlaceHeading } from './PlaceHeading';
import { PlaceNights } from './PlaceNights';
import { PlacePhoto } from './PlacePhoto';

import type { BreadcrumbItem } from '@/components/seo/Breadcrumbs';
import type { ExploreEvent } from '@/features/explore/types/explore.types';
import type { HostPublicDto, VenuePublicDetailDto } from '@c1rcle/contracts';
import type { ReactNode } from 'react';

function nameSize(name: string): string {
  if (name.length > 60) return styles['nameLongest'] ?? '';
  return name.length > 24 ? (styles['nameLong'] ?? '') : '';
}

function PlaceHero({
  name,
  line,
  photo,
  poster,
  crumbs,
  children,
}: {
  readonly name: string;
  readonly line: string;
  /** Their own picture. */
  readonly photo: string | null;
  /** Without one, the next night's poster is used as a blur of colour. */
  readonly poster: string | null;
  readonly crumbs: readonly BreadcrumbItem[];
  readonly children: ReactNode;
}) {
  return (
    <header className={`${styles['hero'] ?? ''} ${photo ? '' : (styles['heroPlain'] ?? '')}`}>
      <div aria-hidden="true" className={styles['heroArt']}>
        <PlacePhoto
          src={photo ?? poster}
          first
          sizes="(max-width: 859px) 100vw, 62vw"
          className={photo ? styles['photo'] : styles['blur']}
        />
      </div>
      <div className={styles['heroWords']}>
        <Breadcrumbs items={crumbs} />
        <h1 className={`${styles['name'] ?? ''} ${nameSize(name)}`}>{name}</h1>
        {line ? <p className={styles['line']}>{line}</p> : null}
        {children}
      </div>
    </header>
  );
}

export function AuthoritativeVenueView({
  venue,
  events,
}: {
  readonly venue: VenuePublicDetailDto;
  /** `null` when the event feed couldn't be read. */
  readonly events: readonly ExploreEvent[] | null;
}) {
  const path = `/venue/${encodeURIComponent(venue.slug)}`;
  const where = venueWhere(venue);
  const { line, about } = venueWords(venue);
  const hasAbout = about !== '' || venue.facilities.length > 0;
  return (
    <article className={ui['page']}>
      <PlaceHero
        name={venue.name}
        line={line}
        photo={venue.photoUrl}
        poster={posterOf(events?.find((event) => posterOf(event)))}
        crumbs={[
          { label: 'Home', href: '/' },
          { label: 'Venues', href: '/hosts' },
          { label: venue.name, href: path },
        ]}
      >
        {venue.capacity ? (
          <dl className={styles['stats']}>
            <div>
              <dt>Capacity</dt>
              <dd>{venue.capacity.toLocaleString('en-IN')}</dd>
            </div>
          </dl>
        ) : null}
        <div className={styles['buttons']}>
          {where ? (
            <a
              href={where.directions}
              target="_blank"
              rel="noopener noreferrer"
              className={styles['mainButton']}
            >
              Directions
            </a>
          ) : null}
          <CopyLinkButton path={path} wide={!where} />
        </div>
      </PlaceHero>
      <PlaceNights nights={events} />
      {hasAbout || where ? (
        <div className={styles['section']}>
          <div className={hasAbout && where ? styles['columns'] : undefined}>
            {hasAbout ? (
              <section aria-labelledby="about-place">
                <PlaceHeading
                  id="about-place"
                  text={about ? 'About' : 'What’s'}
                  orange={about ? 'the place' : 'here'}
                />
                {about ? <p className={styles['about']}>{about}</p> : null}
                {venue.facilities.length ? (
                  <ul aria-label="Venue facilities" className={styles['chips']}>
                    {venue.facilities.map((facility) => (
                      <li key={facility}>{facility}</li>
                    ))}
                  </ul>
                ) : null}
              </section>
            ) : null}
            {where ? (
              <section aria-labelledby="where-it-is">
                <PlaceHeading id="where-it-is" text="Where" orange="it is" />
                <div className={styles['where']}>
                  <a
                    href={where.map}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`See ${venue.name} on the map`}
                    className={styles['whereLink']}
                  >
                    <span aria-hidden="true" className={styles['dot']} />
                    <span>
                      <span className={styles['whereMain']}>{where.main}</span>
                      {where.rest ? (
                        <span className={styles['whereRest']}>{where.rest}</span>
                      ) : null}
                    </span>
                  </a>
                  <a
                    href={where.directions}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles['whiteButton']}
                  >
                    Directions
                  </a>
                </div>
              </section>
            ) : null}
          </div>
        </div>
      ) : null}
      <div className={styles['end']} />
    </article>
  );
}

export function AuthoritativeHostView({
  host,
  events,
}: {
  readonly host: HostPublicDto;
  /** `null` when the event feed couldn't be read. */
  readonly events: readonly ExploreEvent[] | null;
}) {
  const path = `/host/${encodeURIComponent(host.slug)}`;
  const city = sharedCity((events ?? []).map(cityOf).filter(Boolean));
  return (
    <article className={ui['page']}>
      <PlaceHero
        name={host.name}
        line={city ? `Host in ${city}.` : 'Host on THE C1RCLE.'}
        photo={null}
        poster={posterOf(events?.find((event) => posterOf(event)))}
        crumbs={[
          { label: 'Home', href: '/' },
          { label: 'Hosts', href: '/hosts' },
          { label: host.name, href: path },
        ]}
      >
        <div className={styles['buttons']}>
          <CopyLinkButton path={path} wide />
        </div>
      </PlaceHero>
      <PlaceNights nights={events} showVenue />
      <div className={styles['end']} />
    </article>
  );
}
