import Link from 'next/link';

import ui from '@/components/ui/ui.module.css';
import { EventPosterArt } from '@/features/event-detail/components/EventPosterArt';
import { formatEventTime, formatShortDay } from '@/features/event-detail/event-detail-format';
import { FALLBACK_IMAGE } from '@/features/event-detail/event-detail-mapping';
import account from '@/features/profile/components/Account.module.css';
import { AccountPage, SectionHeading } from '@/features/profile/components/AccountPage';
import { GuestAvatar } from '@/features/profile/components/GuestAvatar';
import profileStyles from '@/features/profile/components/Profile.module.css';
import { profileNameClass } from '@/features/profile/components/ProfileHeader';

import { GuestSocialActions } from './GuestSocialActions';

import type { SocialGuestProfile } from '@c1rcle/contracts/guest-social';

export function SocialProfileView({
  profile,
  isSelf,
}: {
  profile: SocialGuestProfile;
  isSelf: boolean;
}) {
  const { identity, upcomingEvents } = profile;
  return (
    <AccountPage>
      <div className={profileStyles['split']}>
        <section aria-label="Profile" className={profileStyles['you']}>
          <GuestAvatar
            name={identity.displayName}
            url={identity.avatarUrl}
            size="big"
            label={`${identity.displayName}’s photo`}
          />
          <h1 className={profileNameClass(identity.displayName)}>{identity.displayName}</h1>
          {identity.interests.length > 0 && (
            <ul
              aria-label="Their scenes"
              className={`${account['chips'] ?? ''} ${profileStyles['scenes'] ?? ''}`}
            >
              {identity.interests.map((interest) => (
                <li key={interest} className={account['chip']}>
                  {interest}
                </li>
              ))}
            </ul>
          )}
          {isSelf ? (
            <>
              <div className={profileStyles['buttons']}>
                <Link href="/profile?view=settings&section=social" className={account['soft']}>
                  Privacy settings
                </Link>
              </div>
              <p className={profileStyles['safety']}>This is how other guests see you.</p>
            </>
          ) : (
            <GuestSocialActions targetId={identity.id} />
          )}
        </section>

        <div className={profileStyles['main']}>
          <section aria-labelledby="their-nights" className={profileStyles['part']}>
            <SectionHeading id="their-nights" first="Next" second="nights" />
            {upcomingEvents.length === 0 ? (
              <p className={account['note']}>No nights to show right now.</p>
            ) : (
              <div className={account['grid']}>
                {upcomingEvents.map((event) => (
                  <Link
                    key={event.id}
                    href={`/event/${encodeURIComponent(event.slug)}`}
                    className={ui['poster']}
                  >
                    <span className={ui['art']}>
                      <EventPosterArt
                        subject={{ title: event.title, image: event.imageUrl ?? FALLBACK_IMAGE }}
                      />
                    </span>
                    <span className={ui['shade']} />
                    <span className={ui['day']}>{formatShortDay(event.startAt)}</span>
                    <span className={ui['words']}>
                      <span className={ui['name']}>{event.title}</span>
                      <span className={ui['place']}>{formatEventTime(event.startAt)}</span>
                    </span>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </AccountPage>
  );
}
