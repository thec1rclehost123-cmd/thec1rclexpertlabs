import Link from 'next/link';

import { SocialPrivacyPanel } from '@/features/social/SocialPrivacyPanel';

import account from './Account.module.css';
import { BackLink } from './AccountPage';
import { ChangePasswordControl } from './ChangePasswordFormClient';
import { PersonalProfileFormClient } from './PersonalProfileFormClient';
import styles from './Settings.module.css';
import { SignOutControl } from './SignOutControl';

import type { ProfileIdentity, ProfileSettingsSection } from '../types/profile.types';
import type { UpsertGuestProfileRequest } from '@c1rcle/contracts';

const settingsSections: readonly {
  href: string;
  label: string;
  value: ProfileSettingsSection;
}[] = [
  { href: '/profile?view=settings&section=personal', label: 'Profile', value: 'personal' },
  { href: '/profile?view=settings&section=social', label: 'Privacy', value: 'social' },
  {
    href: '/profile?view=settings&section=account',
    label: 'Account and security',
    value: 'account',
  },
];

export function ProfileSettings({
  activeSection,
  identity,
  profileFields,
}: {
  activeSection: ProfileSettingsSection;
  identity: ProfileIdentity;
  profileFields: Pick<UpsertGuestProfileRequest, 'dateOfBirth' | 'tastes' | 'intents'> | null;
}) {
  return (
    <section
      id="profile-settings"
      aria-labelledby="profile-settings-heading"
      className={styles['split']}
    >
      <div className={styles['side']}>
        <BackLink />
        <h1
          id="profile-settings-heading"
          className={`${account['live'] ?? ''} ${styles['title'] ?? ''}`}
        >
          Settings
        </h1>
        <nav aria-label="Settings" className={styles['nav']}>
          {settingsSections.map((section) => (
            <Link
              key={section.value}
              href={section.href}
              aria-current={section.value === activeSection ? 'page' : undefined}
            >
              {section.label}
            </Link>
          ))}
        </nav>
      </div>

      <div className={styles['main']}>
        {activeSection === 'personal' ? (
          profileFields ? (
            <PersonalProfileFormClient identity={identity} profileFields={profileFields} />
          ) : (
            <div role="status">
              <h2 className={styles['heading']}>Profile</h2>
              <p className={account['note']}>
                Finish setting up your account to edit your profile.
              </p>
              <Link
                href={`/onboarding?next=${encodeURIComponent('/profile?view=settings&section=personal')}`}
                className={`${account['orange'] ?? ''} ${account['gapTop'] ?? ''}`}
              >
                Finish setup
              </Link>
            </div>
          )
        ) : activeSection === 'social' ? (
          <SocialPrivacyPanel />
        ) : (
          <AccountSecurityPanel identity={identity} />
        )}
      </div>
    </section>
  );
}

function Row({
  name,
  detail,
  action,
  href,
  label,
}: {
  readonly name: string;
  readonly detail: string;
  readonly action: string;
  readonly href: string;
  readonly label: string;
}) {
  return (
    <Link href={href} aria-label={label} className={account['line']}>
      <span className={account['words']}>
        <span className={account['key']}>{name}</span>
        <span className={account['detail']}>{detail}</span>
      </span>
      <span className={account['action']}>{action}</span>
    </Link>
  );
}

function Fact({ name, detail }: { readonly name: string; readonly detail: string }) {
  return (
    <div className={account['line']}>
      <div className={account['words']}>
        <span className={account['key']}>{name}</span>
        <span className={account['detail']}>{detail}</span>
      </div>
    </div>
  );
}

function AccountSecurityPanel({ identity }: { identity: ProfileIdentity }) {
  return (
    <>
      <h2 className={styles['heading']}>Account and security</h2>
      <div className={styles['list']}>
        <Fact name="Phone" detail={identity.phoneNumber ?? 'Not added'} />
        <Fact name="Email" detail={identity.email ?? 'Not added'} />
        <Row
          name="Need to change your phone or email?"
          detail="You can’t change them here yet"
          action="Get help"
          href="/help"
          label="Get help with your phone or email"
        />
        <ChangePasswordControl />
        <Row
          name="Forgot your password?"
          detail="We’ll email you a link to set a new one"
          action="Get a link"
          href="/forgot-password"
          label="Forgot your password? Get a link by email"
        />
        <Row
          name="Orders"
          detail="Every ticket you’ve bought"
          action="Open"
          href="/tickets"
          label="Open your orders"
        />
        <Fact
          name="Payments"
          detail="You enter card, UPI or bank details with Razorpay at checkout. They aren’t saved in your profile."
        />
        <Row
          name="Delete account"
          detail="Our team checks it’s you, then tells you what happens next. Nothing is deleted right away."
          action="Ask us"
          href="/help?request=account-deletion"
          label="Request account deletion"
        />
        <div className={styles['end']}>
          <SignOutControl />
          <Link href="/privacy" className={account['link']}>
            Privacy policy
          </Link>
          <Link href="/terms" className={account['link']}>
            Terms
          </Link>
        </div>
      </div>
    </>
  );
}
