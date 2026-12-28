import Image from 'next/image';
import { Fragment, useState } from 'react';

import {
  MEDIA_GALLERY_FIELD,
  MEDIA_SPOTLIGHTS_FIELD,
  MEDIA_YOUTUBE_FIELD,
  isHttpsUrl,
  spotlightField,
  validateEventMedia,
} from '@/lib/events/event-media';

import { ClockTimeField } from './ClockTimeField';
import styles from './event-editor.module.css';
import { FieldErrorText, invalidFieldProps } from './EventEditorParts';

import type {
  EventEditorDraft,
  EventEditorMediaDraft,
  PartnerEventArtwork,
} from '@/data/partner-data-source';
import type { FieldIssue } from '@/lib/events/field-issues';

type Spotlight = EventEditorMediaDraft['spotlights'][number];
const SPOTLIGHT_LINK_FIELD = 'spotlight-link';

export function EventMediaStep({
  draft,
  update,
  issues = [],
}: {
  readonly draft: EventEditorDraft;
  readonly update: (next: Partial<EventEditorDraft>) => void;
  readonly issues?: readonly FieldIssue[];
}) {
  const media = draft.media ?? { youtubeUrl: '', gallery: [], spotlights: [] };
  const [editing, setEditing] = useState<Spotlight | null>(null);
  const [error, setError] = useState('');
  const change = (values: Partial<EventEditorMediaDraft>) => {
    update({ media: { ...media, ...values } });
  };
  const artwork = (file: File): PartnerEventArtwork | null => {
    if (
      !['image/jpeg', 'image/png', 'image/webp'].includes(file.type) ||
      file.size > 5 * 1024 * 1024
    ) {
      setError('Use JPG, PNG or WebP images up to 5 MB.');
      return null;
    }
    setError('');
    return { type: 'image', value: URL.createObjectURL(file), alt: file.name, file };
  };
  // The Save button is disabled for an invalid spotlight; say why for the link.
  const spotlightLinkIssues: readonly FieldIssue[] =
    editing?.link && !isHttpsUrl(editing.link)
      ? [{ field: SPOTLIGHT_LINK_FIELD, message: 'Spotlight links must use HTTPS.' }]
      : [];
  return (
    <section className={styles['mediaStep']} aria-labelledby="media-heading">
      <h2 id="media-heading">Media</h2>
      <label className={styles['mediaField']}>
        YouTube video (optional)
        <input
          id={MEDIA_YOUTUBE_FIELD}
          type="url"
          placeholder="https://www.youtube.com/watch?v=…"
          value={media.youtubeUrl}
          onChange={(event) => {
            change({ youtubeUrl: event.target.value });
          }}
          {...invalidFieldProps(issues, MEDIA_YOUTUBE_FIELD)}
        />
      </label>
      <FieldErrorText issues={issues} field={MEDIA_YOUTUBE_FIELD} />
      <div className={styles['promoHeading']}>
        <h3>Image gallery</h3>
        <label className={styles['mediaUpload']}>
          + Add images
          <input
            type="file"
            multiple
            accept="image/jpeg,image/png,image/webp"
            aria-label="Add gallery images"
            disabled={media.gallery.length >= 10}
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []);
              const images = files
                .map(artwork)
                .filter((image): image is PartnerEventArtwork => image !== null);
              if (media.gallery.length + images.length > 10) {
                setError('Add up to 10 gallery images.');
                return;
              }
              change({ gallery: [...media.gallery, ...images] });
              event.target.value = '';
            }}
          />
        </label>
      </div>
      <div className={styles['mediaGallery']}>
        {media.gallery.map((image, index) => (
          <div key={image.value}>
            {image.type === 'image' ? (
              <Image src={image.value} alt={image.alt ?? ''} width={200} height={160} unoptimized />
            ) : null}
            <button
              type="button"
              aria-label={`Remove gallery image ${String(index + 1)}`}
              onClick={() => {
                change({ gallery: media.gallery.filter((_, position) => position !== index) });
              }}
            >
              ×
            </button>
          </div>
        ))}
      </div>
      <FieldErrorText issues={issues} field={MEDIA_GALLERY_FIELD} />
      <div className={styles['promoHeading']}>
        <h3>Artist & sponsor spotlights</h3>
        <button
          type="button"
          className={styles['outlineButton']}
          disabled={media.spotlights.length >= 12}
          onClick={() => {
            setEditing({
              id: crypto.randomUUID(),
              title: '',
              link: '',
              description: '',
              startTime: '',
              endTime: '',
            });
          }}
        >
          + Add spotlight
        </button>
      </div>
      <FieldErrorText issues={issues} field={MEDIA_SPOTLIGHTS_FIELD} />
      {media.spotlights.map((feature) => (
        <Fragment key={feature.id}>
          <div className={styles['compactTierRow']}>
            <div>
              <strong>{feature.title}</strong>
              <span>{feature.description}</span>
            </div>
            <div className={styles['tierActions']}>
              <button
                type="button"
                className={styles['tierEdit']}
                aria-label={`Edit spotlight ${feature.title}`}
                onClick={() => {
                  setEditing(feature);
                }}
              >
                ✎
              </button>
              <button
                type="button"
                className={styles['tierEdit']}
                aria-label={`Remove spotlight ${feature.title}`}
                onClick={() => {
                  change({ spotlights: media.spotlights.filter((item) => item.id !== feature.id) });
                }}
              >
                ×
              </button>
            </div>
          </div>
          <FieldErrorText issues={issues} field={spotlightField(feature.id)} prefix />
        </Fragment>
      ))}
      {error ? <p role="alert">{error}</p> : null}
      {editing ? (
        <dialog
          className={styles['tierDialog']}
          aria-label="Edit spotlight"
          ref={(node) => {
            if (node && !node.open) node.showModal();
          }}
          onCancel={() => {
            setEditing(null);
          }}
        >
          <div className={styles['tierDialogHeader']}>
            <h2>Spotlight</h2>
            <button
              type="button"
              aria-label="Close spotlight"
              onClick={() => {
                setEditing(null);
              }}
            >
              ×
            </button>
          </div>
          <div className={styles['spotlightFields']}>
            <label>
              Title
              <input
                value={editing.title}
                maxLength={120}
                onChange={(event) => {
                  setEditing({ ...editing, title: event.target.value });
                }}
              />
            </label>
            <label>
              Link (optional)
              <input
                type="url"
                value={editing.link}
                onChange={(event) => {
                  setEditing({ ...editing, link: event.target.value });
                }}
                {...invalidFieldProps(spotlightLinkIssues, SPOTLIGHT_LINK_FIELD)}
              />
            </label>
            <FieldErrorText issues={spotlightLinkIssues} field={SPOTLIGHT_LINK_FIELD} />
            <label className={styles['mediaUpload']}>
              Upload image
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                aria-label="Spotlight image"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) {
                    const image = artwork(file);
                    if (image) setEditing({ ...editing, artwork: image });
                  }
                }}
              />
            </label>
            {editing.artwork?.type === 'image' ? (
              <div className={styles['spotlightImage']}>
                <Image
                  src={editing.artwork.value}
                  alt={editing.title}
                  width={140}
                  height={140}
                  unoptimized
                />
                <button
                  type="button"
                  className={styles['outlineButton']}
                  onClick={() => {
                    const { artwork: _image, ...rest } = editing;
                    setEditing(rest);
                  }}
                >
                  Remove image
                </button>
              </div>
            ) : null}
            <div className={styles['promoFields']}>
              <div className={styles['promoTimeField']}>
                <span aria-hidden="true">Start time (IST)</span>
                <ClockTimeField
                  label="Start time (IST)"
                  value={editing.startTime}
                  optional
                  onChange={(next) => {
                    setEditing({ ...editing, startTime: next });
                  }}
                />
              </div>
              <div className={styles['promoTimeField']}>
                <span aria-hidden="true">End time (IST)</span>
                <ClockTimeField
                  label="End time (IST)"
                  value={editing.endTime}
                  optional
                  onChange={(next) => {
                    setEditing({ ...editing, endTime: next });
                  }}
                />
              </div>
            </div>
            <label>
              Description (optional)
              <textarea
                rows={3}
                maxLength={350}
                value={editing.description}
                onChange={(event) => {
                  setEditing({ ...editing, description: event.target.value });
                }}
              />
            </label>
          </div>
          <div className={styles['tierDialogFooter']}>
            <button
              type="button"
              className={styles['outlineButton']}
              onClick={() => {
                setEditing(null);
              }}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={
                validateEventMedia({ media: { ...media, spotlights: [editing] } }).length > 0
              }
              onClick={() => {
                change({
                  spotlights: media.spotlights.some((item) => item.id === editing.id)
                    ? media.spotlights.map((item) => (item.id === editing.id ? editing : item))
                    : [...media.spotlights, editing],
                });
                setEditing(null);
              }}
            >
              Save spotlight
            </button>
          </div>
        </dialog>
      ) : null}
    </section>
  );
}
