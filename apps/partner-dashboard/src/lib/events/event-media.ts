import { issueMessages } from './field-issues';

import type { FieldIssue } from './field-issues';
import type { EventEditorDraft } from '@/data/partner-data-source';

export const MEDIA_YOUTUBE_FIELD = 'media-youtube';
export const MEDIA_GALLERY_FIELD = 'media-gallery';
export const MEDIA_SPOTLIGHTS_FIELD = 'media-spotlights';
export const spotlightField = (id: string) => `spotlight-${id}`;

export function isHttpsUrl(value: string): boolean {
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

export function validateEventMedia(
  draft: Pick<EventEditorDraft, 'media' | 'visibilityMode'>,
): string[] {
  return issueMessages(eventMediaIssues(draft));
}

export function eventMediaIssues(
  draft: Pick<EventEditorDraft, 'media' | 'visibilityMode'>,
): FieldIssue[] {
  const media = draft.media;
  if (!media) return [];
  const errors: FieldIssue[] = [];
  if (media.youtubeUrl) {
    try {
      const url = new URL(media.youtubeUrl);
      if (
        url.protocol !== 'https:' ||
        !['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'].includes(url.hostname)
      )
        errors.push({ field: MEDIA_YOUTUBE_FIELD, message: 'Use a valid HTTPS YouTube link.' });
    } catch {
      errors.push({ field: MEDIA_YOUTUBE_FIELD, message: 'Use a valid HTTPS YouTube link.' });
    }
  }
  if (media.gallery.length > 10)
    errors.push({ field: MEDIA_GALLERY_FIELD, message: 'Add up to 10 gallery images.' });
  if (media.spotlights.length > 12)
    errors.push({ field: MEDIA_SPOTLIGHTS_FIELD, message: 'Add up to 12 spotlights.' });
  for (const feature of media.spotlights) {
    if (!feature.title.trim())
      errors.push({
        field: spotlightField(feature.id),
        message: 'Add a title to every spotlight.',
      });
    if (feature.link && !isHttpsUrl(feature.link))
      errors.push({
        field: spotlightField(feature.id),
        message: 'Spotlight links must use HTTPS.',
      });
    if (feature.description.length > 350)
      errors.push({
        field: spotlightField(feature.id),
        message: 'Spotlight descriptions must be 350 characters or fewer.',
      });
  }
  const images = [
    ...media.gallery,
    ...media.spotlights.flatMap((feature) => (feature.artwork ? [feature.artwork] : [])),
  ];
  for (const image of images) {
    if (
      image.file &&
      (!['image/jpeg', 'image/png', 'image/webp'].includes(image.file.type) ||
        image.file.size > 5 * 1024 * 1024)
    )
      errors.push({
        field: MEDIA_GALLERY_FIELD,
        message: 'Use JPG, PNG or WebP images up to 5 MB.',
      });
  }
  if ((draft.visibilityMode === 'code' || draft.visibilityMode === 'invited') && images.length)
    errors.push({
      field: MEDIA_GALLERY_FIELD,
      message:
        'Gallery and spotlight images are currently available for public or unlisted events only.',
    });
  return errors;
}
