/* eslint-disable no-restricted-syntax -- pictures made by ImageResponse only understand inline styles */
import { ImageResponse } from 'next/og';

import { createApiClient } from '@c1rcle/api-client';
import { getClientEnv } from '@c1rcle/config';
import { eventPublicDetailDtoSchema } from '@c1rcle/contracts';

import { formatEventTime, formatShortDay } from '@/features/event-detail/event-detail-format';

import type { EventPublicDetailDto } from '@c1rcle/contracts';
import type { ReactElement } from 'react';

// Says nothing about the event: private events share this address too.
export const alt = 'Event on THE C1RCLE';
export const size = { width: 1200, height: 630 };
export const contentType = 'image/png';
export const revalidate = 0;

const POSTER_WIDTH = 474;
const MAX_POSTER_BYTES = 8 * 1024 * 1024;
const POSTER_HOSTS = [
  'thec1rcle.com',
  'storage.googleapis.com',
  'firebasestorage.googleapis.com',
] as const;

/** Only our own picture hosts, so an event can't make this server open any address it likes. */
function isPosterHost(url: URL): boolean {
  if (url.origin === new URL(getClientEnv().NEXT_PUBLIC_API_BASE_URL).origin) return true;
  return (
    url.protocol === 'https:' &&
    POSTER_HOSTS.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`))
  );
}

/** The poster as a data address, or null when it is missing, broken, too big or a type this can't draw. */
async function loadPoster(address: string | null): Promise<string | null> {
  if (!address) return null;
  try {
    const url = new URL(address);
    if (!isPosterHost(url)) return null;
    // eslint-disable-next-line no-restricted-globals -- the API client reads JSON, and this is a picture file
    const response = await fetch(url, {
      cache: 'no-store',
      redirect: 'error',
      signal: AbortSignal.timeout(4_000),
    });
    if (!response.ok || Number(response.headers.get('content-length') ?? 0) > MAX_POSTER_BYTES)
      return null;
    const bytes = Buffer.from(await response.arrayBuffer());
    if (bytes.length > MAX_POSTER_BYTES) return null;
    // Read from the file itself. ImageResponse draws nothing at all for WebP.
    const type = bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]))
      ? 'image/jpeg'
      : bytes.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]))
        ? 'image/png'
        : null;
    return type ? `data:${type};base64,${bytes.toString('base64')}` : null;
  } catch {
    return null;
  }
}

async function loadEvent(eventId: string): Promise<EventPublicDetailDto | null> {
  try {
    const event = await createApiClient({ maxRetries: 0, timeoutMs: 5_000 }).get({
      path: `/api/v2/public/events/${encodeURIComponent(eventId)}`,
      schema: eventPublicDetailDtoSchema,
    });
    return event.visibilityMode === 'public' || event.visibilityMode === 'unlisted' ? event : null;
  } catch {
    return null;
  }
}

/** The bundled letters come in one weight, so an outline makes them bold. */
const bold = (width: number) => ({ WebkitTextStroke: `${String(width)}px #fff` });

function Brand({ fontSize }: { readonly fontSize: number }) {
  return (
    <div style={{ display: 'flex', fontSize, letterSpacing: -fontSize * 0.05, ...bold(3) }}>
      THE C1RCLE
    </div>
  );
}

/** The same picture for a private event, a missing one and a server that's down. */
function PlainCard() {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        width: '100%',
        height: '100%',
        background: 'linear-gradient(180deg, #7a2a0c, #1f0a02)',
        color: '#fff',
      }}
    >
      <Brand fontSize={120} />
    </div>
  );
}

function titleSize(title: string): number {
  const longest = Math.max(...title.split(/\s+/).map((word) => word.length));
  const byLength =
    title.length <= 12 ? 103 : title.length <= 26 ? 84 : title.length <= 60 ? 60 : 46;
  return Math.min(byLength, Math.floor(1_080 / longest));
}

function EventCard({
  event,
  poster,
}: {
  readonly event: EventPublicDetailDto;
  readonly poster: string | null;
}) {
  const longest = Math.max(...event.title.split(/\s+/).map((word) => word.length));
  const lettering = Math.min(
    120,
    Math.floor(640 / longest),
    Math.floor(Math.sqrt(200_000 / event.title.length)),
  );
  const city = event.externalLocation?.city ?? event.venue?.address.city;
  // A host who hides the address may not want the venue's name passed around either.
  const venue =
    event.addressDisclosure === 'public'
      ? (event.externalLocation?.name ?? event.venue?.name)
      : undefined;
  const where = [venue, city].filter(Boolean).join(', ');
  const when =
    event.status === 'cancelled'
      ? 'Cancelled'
      : event.status === 'postponed'
        ? 'Postponed'
        : `${formatShortDay(event.startAt)}, ${formatEventTime(event.startAt)}`;
  return (
    <div
      style={{
        position: 'relative',
        display: 'flex',
        width: '100%',
        height: '100%',
        overflow: 'hidden',
        background: '#7a2a0c',
        color: '#fff',
      }}
    >
      {/* The poster's own colours, blurred, stand in for the page colour. */}
      {poster ? (
        <img
          src={poster}
          alt=""
          width={1_700}
          height={1_300}
          style={{
            position: 'absolute',
            top: -335,
            left: -13,
            objectFit: 'cover',
            filter: 'blur(90px)',
          }}
        />
      ) : null}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: size.width,
          height: size.height,
          display: 'flex',
          background: poster ? 'rgba(0, 0, 0, 0.5)' : 'transparent',
        }}
      />
      <div
        style={{
          display: 'flex',
          width: POSTER_WIDTH,
          height: '100%',
          padding: poster ? 0 : '150px 28px 0',
          justifyContent: 'center',
          overflow: 'hidden',
          background: 'linear-gradient(180deg, #9a3610, #371205)',
        }}
      >
        {poster ? (
          <img
            src={poster}
            alt=""
            width={POSTER_WIDTH}
            height={630}
            style={{ objectFit: 'cover', objectPosition: '50% 0' }}
          />
        ) : (
          <div
            style={{
              display: 'flex',
              fontSize: lettering,
              lineHeight: 1,
              textAlign: 'center',
              textTransform: 'uppercase',
              ...bold(3),
            }}
          >
            {event.title}
          </div>
        )}
      </div>
      <div
        style={{
          display: 'flex',
          flex: 1,
          flexDirection: 'column',
          justifyContent: 'space-between',
          padding: '60px 55px 53px 60px',
          borderLeft: '4px dashed rgba(255, 255, 255, 0.6)',
        }}
      >
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div
            style={{
              display: 'block',
              fontSize: titleSize(event.title),
              letterSpacing: -titleSize(event.title) * 0.045,
              lineClamp: 5,
              lineHeight: 1,
              ...bold(3),
            }}
          >
            {event.title}
          </div>
          <div
            style={{ display: 'flex', marginTop: 34, fontSize: 42, lineHeight: 1.3, ...bold(1) }}
          >
            {when}
          </div>
          {where ? (
            <div
              style={{ display: 'block', fontSize: 42, lineClamp: 2, lineHeight: 1.3, ...bold(1) }}
            >
              {where}
            </div>
          ) : null}
        </div>
        <Brand fontSize={41} />
      </div>
    </div>
  );
}

/** Drawn completely before answering, so a picture that fails can still be replaced. */
async function draw(card: ReactElement): Promise<Response> {
  const picture = await new ImageResponse(card, size).arrayBuffer();
  if (picture.byteLength === 0) throw new Error('The picture came out empty.');
  return new Response(picture, {
    headers: {
      'content-type': contentType,
      // Short, so a night that moves, is cancelled or turns private isn't shown for long.
      'cache-control': 'public, max-age=300, s-maxage=300',
    },
  });
}

export default async function EventLinkPicture({
  params,
}: {
  readonly params: Promise<{ eventId: string }>;
}): Promise<Response> {
  const { eventId } = await params;
  let decoded = eventId;
  try {
    decoded = decodeURIComponent(eventId);
  } catch {
    // Already plain.
  }
  const event = await loadEvent(decoded);
  if (!event) return draw(<PlainCard />);
  const poster = await loadPoster(event.imageUrl);
  for (const picture of poster ? [poster, null] : [null]) {
    const card = <EventCard event={event} poster={picture} />;
    try {
      return await draw(card);
    } catch {
      // Try again without the poster, then with nothing about the event.
    }
  }
  return draw(<PlainCard />);
}
