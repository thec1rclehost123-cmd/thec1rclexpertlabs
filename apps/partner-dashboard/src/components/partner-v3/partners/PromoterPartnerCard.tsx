import Image from 'next/image';
import { useState } from 'react';

import { Button } from '@/components/partner-v3/Button';

import styles from './partners.module.css';

import type { PromoterPartnerRecord } from '@/data/partner-data-source';

export function PromoterPartnerCard({
  partner,
  connecting = false,
  connectError = null,
  onConnect,
}: {
  readonly partner: PromoterPartnerRecord;
  readonly connecting?: boolean;
  readonly connectError?: string | null;
  readonly onConnect?: ((partner: PromoterPartnerRecord) => void) | undefined;
}) {
  const [coverFailed, setCoverFailed] = useState(false);
  const [avatarFailed, setAvatarFailed] = useState(false);
  const isDiscover = partner.state === 'discover';
  const coverSrc = partner.coverUrl && !coverFailed ? partner.coverUrl : null;
  const avatarSrc = partner.avatarUrl && !avatarFailed ? partner.avatarUrl : null;
  const meta = [partner.role, partner.location === '—' ? '' : partner.location]
    .filter(Boolean)
    .join(' · ');
  const bio = partner.bio?.trim() ?? '';
  const genres = [...new Set(partner.genres.map((genre) => genre.trim()).filter(Boolean))].slice(
    0,
    3,
  );

  return (
    <article className={styles['promoterPartnerCard']}>
      <div className={styles['promoterPartnerCover']}>
        {coverSrc ? (
          <Image
            src={coverSrc}
            alt=""
            fill
            sizes="360px"
            unoptimized
            onError={() => {
              setCoverFailed(true);
            }}
          />
        ) : null}
        <span className={styles['promoterKindLabel']}>{partner.kind}</span>
        <span className={styles['promoterInitial']}>
          {avatarSrc ? (
            <Image
              src={avatarSrc}
              alt={`${partner.name} profile`}
              fill
              sizes="64px"
              unoptimized
              onError={() => {
                setAvatarFailed(true);
              }}
            />
          ) : (
            <span aria-hidden="true">{partner.initials}</span>
          )}
        </span>
      </div>
      <div className={styles['promoterPartnerBody']}>
        <div className={styles['promoterPartnerHeading']}>
          <h2 title={partner.name}>{partner.name}</h2>
          {meta ? <p>{meta}</p> : null}
        </div>
        <div className={styles['promoterPartnerDetails']}>
          <p
            className={bio ? styles['promoterPartnerBio'] : styles['promoterPartnerBioEmpty']}
            title={bio || undefined}
          >
            {bio || 'No details added yet'}
          </p>
          {genres.length > 0 ? (
            <ul className={styles['promoterGenres']} aria-label="Genres">
              {genres.map((genre) => (
                <li key={genre}>{genre}</li>
              ))}
            </ul>
          ) : null}
        </div>
        {connectError ? (
          <p role="alert" className={styles['requestError'] ?? ''}>
            {connectError}
          </p>
        ) : null}
        {isDiscover ? (
          <Button
            type="button"
            variant="secondary"
            disabled={connecting || !onConnect}
            onClick={() => onConnect?.(partner)}
          >
            {connecting ? 'Connecting…' : 'Connect'}
          </Button>
        ) : (
          <span className={styles['promoterConnected']}>
            <span aria-hidden="true">●</span> Connected
          </span>
        )}
      </div>
    </article>
  );
}
