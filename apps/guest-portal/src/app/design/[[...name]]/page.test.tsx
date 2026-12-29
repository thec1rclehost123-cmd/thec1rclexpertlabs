import { beforeEach, describe, expect, it, vi } from 'vitest';

import DesignPage, { generateMetadata } from './page';

const seo = vi.hoisted(() => ({ production: false }));

vi.mock('@/lib/seo/site', () => ({ isProductionSeo: () => seo.production }));
vi.mock('@/design/DesignLoader', () => ({ DesignLoader: () => null }));
vi.mock('next/navigation', () => ({
  notFound: () => {
    throw new Error('not found');
  },
}));

const props = (...name: string[]) => ({ params: Promise.resolve({ name }) });

describe('design pages', () => {
  beforeEach(() => {
    seo.production = false;
  });

  it('opens a designed page', async () => {
    await expect(DesignPage(props('pay'))).resolves.toBeTruthy();
    await expect(DesignPage(props('link-preview'))).resolves.toBeTruthy();
  });

  it('gives a 404 for an unknown page', async () => {
    await expect(generateMetadata(props('nope'))).rejects.toThrow('not found');
  });

  it('is never available on the live site', async () => {
    seo.production = true;
    await expect(generateMetadata(props('pay'))).rejects.toThrow('not found');
    await expect(DesignPage(props())).rejects.toThrow('not found');
  });
});
