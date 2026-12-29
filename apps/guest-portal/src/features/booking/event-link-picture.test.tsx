// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import EventLinkPicture, { alt } from '@/app/event/[eventId]/opengraph-image';

const mocks = vi.hoisted(() => ({ get: vi.fn(), cards: [] as string[], failWithPoster: false }));
vi.mock('@c1rcle/api-client', () => ({ createApiClient: () => ({ get: mocks.get }) }));
vi.mock('next/og', async () => {
  const { renderToStaticMarkup } = await import('react-dom/server');
  return {
    ImageResponse: class {
      private readonly html: string;
      constructor(card: React.ReactElement) {
        this.html = renderToStaticMarkup(card);
      }
      arrayBuffer() {
        if (mocks.failWithPoster && this.html.includes('<img'))
          return Promise.reject(new Error('bad picture'));
        mocks.cards.push(this.html);
        return Promise.resolve(new TextEncoder().encode(this.html).buffer);
      }
    },
  };
});

const EVENT = {
  slug: 'red-lamp',
  title: 'Red Lamp',
  imageUrl: 'https://thec1rcle.com/events/red.png',
  startAt: '2027-01-02T16:30:00.000Z',
  status: 'published',
  visibilityMode: 'public',
  addressDisclosure: 'public',
  venue: { name: 'The Basement', address: { city: 'Pune' } },
};
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]);
const fetchMock = vi.fn<typeof fetch>();
const picture = async () => {
  const response = await EventLinkPicture({ params: Promise.resolve({ eventId: 'red-lamp' }) });
  expect(response.headers.get('content-type')).toBe('image/png');
  return mocks.cards.at(-1) ?? '';
};

beforeEach(() => {
  mocks.get.mockReset().mockResolvedValue(EVENT);
  mocks.cards.length = 0;
  mocks.failWithPoster = false;
  fetchMock.mockReset().mockImplementation(() => Promise.resolve(new Response(PNG)));
  vi.stubGlobal('fetch', fetchMock);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe('picture for shared event links', () => {
  it('shows the poster, name, day and place of a public event', async () => {
    const card = await picture();
    expect(card).toContain('data:image/png;base64,');
    expect(card).toContain('Red Lamp');
    expect(card).toContain('Sat, 2 Jan, 10 PM');
    expect(card).toContain('The Basement, Pune');
  });

  it.each([
    ['private by code', () => mocks.get.mockResolvedValue({ ...EVENT, visibilityMode: 'code' })],
    ['invitation only', () => mocks.get.mockResolvedValue({ ...EVENT, visibilityMode: 'invited' })],
    ['missing', () => mocks.get.mockRejectedValue(new Error('not found'))],
  ])('shows only the brand when the event is %s', async (_name, arrange) => {
    arrange();
    const card = await picture();
    expect(card).toContain('THE C1RCLE');
    expect(card).not.toMatch(/Red Lamp|Basement|Pune|Jan|<img/);
    expect(fetchMock).not.toHaveBeenCalled();
    expect(alt).not.toContain('private');
  });

  it('leaves the venue out when the host hides the address', async () => {
    mocks.get.mockResolvedValue({ ...EVENT, addressDisclosure: 'after_grant' });
    const card = await picture();
    expect(card).toContain('Pune');
    expect(card).not.toContain('Basement');
  });

  it.each([
    ['is missing', () => fetchMock.mockResolvedValue(new Response(null, { status: 404 }))],
    ['can’t be reached', () => fetchMock.mockRejectedValue(new Error('offline'))],
    ['isn’t a picture', () => fetchMock.mockResolvedValue(new Response('<html>'))],
    [
      'can’t be drawn',
      () => {
        mocks.failWithPoster = true;
      },
    ],
  ])('falls back to the event’s name when the poster %s', async (_name, arrange) => {
    arrange();
    const card = await picture();
    expect(card).not.toContain('<img');
    expect(card).toContain('Red Lamp');
  });

  it.each(['http://169.254.169.254/latest', 'https://thec1rcle.com.evil.test/a.png'])(
    'never opens %s',
    async (imageUrl) => {
      mocks.get.mockResolvedValue({ ...EVENT, imageUrl });
      expect(await picture()).toContain('Red Lamp');
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );
});
