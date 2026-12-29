'use client';

import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';

import { createApiClient, isApiClientError } from '@c1rcle/api-client';
import { guestProfileDtoSchema, upsertGuestProfileSchema } from '@c1rcle/contracts';
import { socialGuestIdentitySchema } from '@c1rcle/contracts/guest-social';

import { csrfHeaders } from '@/lib/bff/csrf';

import account from './Account.module.css';
import { GuestAvatar } from './GuestAvatar';
import styles from './Settings.module.css';

import type { ProfileIdentity } from '../types/profile.types';
import type { UpsertGuestProfileRequest } from '@c1rcle/contracts';

type RetainedProfileFields = Pick<UpsertGuestProfileRequest, 'dateOfBirth' | 'tastes' | 'intents'>;
type PersonalProfileDraft = Pick<
  UpsertGuestProfileRequest,
  'displayName' | 'city' | 'dateOfBirth'
> & {
  tastes: readonly string[];
  intents: string;
};

const profileClient = createApiClient({
  baseUrl: typeof window === 'undefined' ? '' : window.location.origin,
});

/** The scenes other guests can be shown. */
const SCENES: readonly string[] = socialGuestIdentitySchema.shape.interests.element.options;

function sceneKey(scene: string): string {
  return scene.toLowerCase().replace(/[^a-z0-9]/g, '');
}

/** Every known scene, spelled the way this guest already saved it, then any others they saved. */
export function sceneChoices(saved: readonly string[]): string[] {
  const own = new Map(saved.map((scene) => [sceneKey(scene), scene]));
  const known = SCENES.map((scene) => own.get(sceneKey(scene)) ?? scene);
  return [...new Set([...known, ...saved])];
}

function sameDraft(left: PersonalProfileDraft, right: PersonalProfileDraft): boolean {
  return (
    left.displayName === right.displayName &&
    left.city === right.city &&
    left.dateOfBirth === right.dateOfBirth &&
    left.intents === right.intents &&
    left.tastes.toSorted().join('\n') === right.tastes.toSorted().join('\n')
  );
}

export function PersonalProfileFormClient({
  identity,
  profileFields,
}: {
  identity: ProfileIdentity;
  profileFields: RetainedProfileFields;
}) {
  const router = useRouter();
  const initialDraft = useMemo<PersonalProfileDraft>(
    () => ({
      displayName: identity.displayName,
      city: identity.city ?? '',
      dateOfBirth: profileFields.dateOfBirth,
      tastes: profileFields.tastes,
      intents: profileFields.intents.join(', '),
    }),
    [identity.city, identity.displayName, profileFields],
  );
  const [draft, setDraft] = useState(initialDraft);
  const [savedDraft, setSavedDraft] = useState(initialDraft);
  const [nameError, setNameError] = useState<string | null>(null);
  const [cityError, setCityError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const isDirty = !sameDraft(draft, savedDraft);
  const scenes = sceneChoices(savedDraft.tastes);

  function validateName(value: string): string | null {
    if (value.trim().length < 2) return 'Your name needs at least 2 characters.';
    return value.trim().length > 200 ? 'Keep your name to 200 characters or less.' : null;
  }

  function validateCity(value: string): string | null {
    return value.trim().length > 100 ? 'Keep your city to 100 characters or less.' : null;
  }

  async function saveProfile() {
    const nextNameError = validateName(draft.displayName);
    const nextCityError = validateCity(draft.city);
    setNameError(nextNameError);
    setCityError(nextCityError);
    setSaveError(null);
    setSaved(false);
    if (nextNameError !== null || nextCityError !== null) return;

    const parsed = upsertGuestProfileSchema.safeParse({
      displayName: draft.displayName.trim(),
      city: draft.city.trim(),
      dateOfBirth: draft.dateOfBirth,
      tastes: draft.tastes,
      intents: draft.intents
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
    });
    if (!parsed.success) {
      setSaveError(
        draft.tastes.length === 0
          ? 'Pick at least one scene.'
          : 'Check your date of birth and what brings you here.',
      );
      return;
    }

    setSaving(true);
    try {
      const updated = await profileClient.put({
        path: '/api/profile/me',
        body: parsed.data,
        headers: csrfHeaders(),
        schema: guestProfileDtoSchema,
      });
      const nextDraft = {
        displayName: updated.displayName,
        city: updated.city,
        dateOfBirth: updated.dateOfBirth,
        tastes: updated.tastes,
        intents: updated.intents.join(', '),
      };
      setDraft(nextDraft);
      setSavedDraft(nextDraft);
      setSaved(true);
      router.refresh();
    } catch (error) {
      setSaveError(
        isApiClientError(error) && error.status === 401
          ? 'You’ve been logged out. Log in again to save your profile.'
          : isApiClientError(error) && (error.status === 400 || error.status === 422)
            ? 'Check your details and date of birth. Guests must be at least 18 years old.'
            : 'We couldn’t save your profile. Check your connection and try again.',
      );
    } finally {
      setSaving(false);
    }
  }

  function resetChanges() {
    setDraft(savedDraft);
    setNameError(null);
    setCityError(null);
    setSaveError(null);
    setSaved(false);
  }

  function change(next: Partial<PersonalProfileDraft>) {
    setDraft((current) => ({ ...current, ...next }));
    setSaveError(null);
    setSaved(false);
  }

  return (
    <form
      noValidate
      aria-label="Profile"
      onSubmit={(event) => {
        event.preventDefault();
        if (isDirty && !saving) void saveProfile();
      }}
    >
      <h2 className={styles['heading']}>Profile</h2>
      <div className={styles['photo']}>
        <GuestAvatar
          name={identity.displayName}
          url={identity.avatarUrl}
          size="middle"
          label="Your photo"
        />
      </div>

      <div className={styles['two']}>
        <label>
          <span className={styles['label']}>Name</span>
          <input
            name="name"
            autoComplete="name"
            value={draft.displayName}
            aria-invalid={Boolean(nameError)}
            aria-describedby={nameError ? 'profile-name-error' : undefined}
            className={styles['input']}
            onChange={(event) => {
              setNameError(null);
              change({ displayName: event.target.value });
            }}
            onBlur={() => {
              setNameError(validateName(draft.displayName));
            }}
          />
          {nameError && (
            <span id="profile-name-error" className={styles['wrong']}>
              {nameError}
            </span>
          )}
        </label>

        <label>
          <span className={styles['label']}>City (optional)</span>
          <input
            name="address-level2"
            autoComplete="address-level2"
            value={draft.city}
            aria-invalid={Boolean(cityError)}
            aria-describedby={cityError ? 'profile-city-error' : undefined}
            className={styles['input']}
            onChange={(event) => {
              setCityError(null);
              change({ city: event.target.value });
            }}
            onBlur={() => {
              setCityError(validateCity(draft.city));
            }}
          />
          {cityError && (
            <span id="profile-city-error" className={styles['wrong']}>
              {cityError}
            </span>
          )}
        </label>
      </div>

      <label className={styles['wide']}>
        <span className={styles['label']}>Date of birth</span>
        <input
          type="date"
          autoComplete="bday"
          value={draft.dateOfBirth}
          aria-describedby="profile-dob-help"
          className={styles['input']}
          onChange={(event) => {
            change({ dateOfBirth: event.target.value });
          }}
        />
      </label>
      <span id="profile-dob-help" className={styles['help']}>
        Used for age limits. Other guests never see it.
      </span>

      <label className={styles['wide']}>
        <span className={styles['label']}>What brings you here (optional)</span>
        <input
          value={draft.intents}
          autoComplete="off"
          className={styles['input']}
          aria-describedby="profile-intents-help"
          onChange={(event) => {
            change({ intents: event.target.value });
          }}
        />
      </label>
      <span id="profile-intents-help" className={styles['help']}>
        Put a comma between each one.
      </span>

      <h3 id="profile-scenes" className={styles['small']}>
        Your scenes
      </h3>
      <div role="group" aria-labelledby="profile-scenes" className={account['chips']}>
        {scenes.map((scene) => {
          const on = draft.tastes.includes(scene);
          return (
            <button
              key={scene}
              type="button"
              aria-pressed={on}
              className={account['chip']}
              onClick={() => {
                change({
                  tastes: on
                    ? draft.tastes.filter((taste) => taste !== scene)
                    : [...draft.tastes, scene],
                });
              }}
            >
              {scene}
            </button>
          );
        })}
      </div>

      <div className={styles['save']}>
        <button type="submit" disabled={!isDirty || saving} className={account['orange']}>
          {saving ? 'Saving…' : 'Save changes'}
        </button>
        {isDirty ? (
          <button
            type="button"
            disabled={saving}
            onClick={resetChanges}
            className={account['soft']}
          >
            Undo changes
          </button>
        ) : null}
      </div>
      <div aria-live="polite">
        {saveError && (
          <p role="alert" className={account['alert']}>
            {saveError}
          </p>
        )}
        {saved && (
          <p role="status" className={account['good']}>
            Profile saved
          </p>
        )}
      </div>
    </form>
  );
}
