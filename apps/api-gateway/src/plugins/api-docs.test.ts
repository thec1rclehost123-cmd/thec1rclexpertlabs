import { describe, expect, it } from 'vitest';

import { buildApp } from '../app.js';
import { getGatewayConfig } from '../config/index.js';
import { API_DOCS_CATEGORIES, groupFor } from '../lib/api-docs/categories.js';
import { TITLES, titleFor } from '../lib/api-docs/titles.js';

import type { OperationIndex } from '../lib/api-docs/openapi.js';

function testConfig(overrides: Record<string, string> = {}) {
  return getGatewayConfig({
    NODE_ENV: 'test',
    STORAGE_DRIVER: 'memory',
    LOG_LEVEL: 'silent',
    ...overrides,
  });
}

interface OpenApiOperation {
  operationId: string;
  summary?: string;
  description?: string;
  parameters?: { name: string; in: string }[];
  requestBody?: unknown;
  security?: unknown[];
}

describe('API reference (/docs)', () => {
  it('lists every audience and assigns every route to a category', async () => {
    const app = await buildApp({ config: testConfig() });
    const landing = await app.inject('/docs');
    expect(landing.statusCode).toBe(200);
    expect(landing.headers['content-type']).toContain('text/html');
    for (const slug of ['guest', 'partner', 'admin', 'door', 'auth', 'system']) {
      expect(landing.body).toContain(`href="/docs/${slug}"`);
    }
    // One card per audience, open so nothing is hidden on the first visit.
    expect(landing.body.match(/<details class="card glass" open>/g)).toHaveLength(6);
    // A route with no category would surface an "Other" section.
    expect(landing.body).not.toContain('href="/docs/other"');
    await app.close();
  });

  it('serves a Swagger page and a self-contained OpenAPI document per category', async () => {
    const app = await buildApp({ config: testConfig() });
    const page = await app.inject('/docs/guest');
    expect(page.statusCode).toBe(200);
    expect(page.body).toContain('"specUrl":"/docs/guest/openapi.json"');

    for (const slug of ['guest', 'partner', 'admin', 'door', 'auth', 'system']) {
      const res = await app.inject(`/docs/${slug}/openapi.json`);
      expect(res.statusCode).toBe(200);
      const doc = res.json<{
        openapi: string;
        paths: Record<string, Record<string, OpenApiOperation>>;
        components: { schemas: Record<string, unknown> };
      }>();
      expect(doc.openapi).toBe('3.1.0');
      expect(Object.keys(doc.paths).length).toBeGreaterThan(0);

      const text = JSON.stringify(doc);
      expect(text).not.toContain('$defs');
      for (const match of text.matchAll(/"\$ref":"#\/components\/schemas\/([^"]+)"/g)) {
        expect(Object.keys(doc.components.schemas)).toContain(match[1]);
      }

      const operationIds = new Set<string>();
      for (const [path, operations] of Object.entries(doc.paths)) {
        expect(path.startsWith('/api/v2/') || path.startsWith('/docs')).toBe(true);
        expect(path.startsWith('/docs')).toBe(false);
        const pathParams = [...path.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);
        for (const [method, operation] of Object.entries(operations)) {
          expect(method).not.toBe('head');
          expect(operationIds.has(operation.operationId)).toBe(false);
          operationIds.add(operation.operationId);
          for (const name of pathParams) {
            expect(operation.parameters).toContainEqual(
              expect.objectContaining({ name, in: 'path' }),
            );
          }
        }
      }
    }
    await app.close();
  });

  it('describes request inputs from the validateV2 Zod schemas', async () => {
    const app = await buildApp({ config: testConfig() });
    const doc = (await app.inject('/docs/guest/openapi.json')).json<{
      paths: Record<string, Record<string, OpenApiOperation>>;
    }>();
    const quote = doc.paths['/api/v2/checkout/quote']?.post;
    expect(quote?.requestBody).toMatchObject({
      content: { 'application/json': { schema: { type: 'object' } } },
    });
    const publicEvents = doc.paths['/api/v2/public/events']?.get;
    expect(publicEvents?.security).toEqual([]);
    await app.close();
  });

  it('documents guest phone verification and email-code sign-in', async () => {
    const app = await buildApp({ config: testConfig() });
    const doc = (await app.inject('/docs/auth/openapi.json')).json<{
      paths: Record<
        string,
        Record<
          string,
          OpenApiOperation & {
            summary?: string;
            description?: string;
            responses: Record<string, unknown>;
          }
        >
      >;
    }>();

    for (const path of ['/api/v2/auth/phone/otp/send', '/api/v2/auth/phone/otp/verify']) {
      const op = doc.paths[path]?.post;
      expect(op?.summary).toContain('guest');
      expect(op?.description).toContain('Guest panel only');
      // Needs a session even though the Auth category is public.
      expect(op?.security).toBeUndefined();
      expect(Object.keys(op?.responses ?? {})).toEqual(
        expect.arrayContaining(['401', '403', '409', '422', '503']),
      );
      expect(op?.requestBody).toMatchObject({
        content: {
          'application/json': { schema: { properties: { phoneNumber: { type: 'string' } } } },
        },
      });
    }

    for (const path of ['/api/v2/auth/email-otp/send', '/api/v2/auth/email-otp/sign-in']) {
      const op = doc.paths[path]?.post;
      expect(op?.description).toContain('Guest panel only');
      expect(op?.security).toEqual([]);
      expect(op?.responses).not.toHaveProperty('401');
    }
    await app.close();
  });

  it('titles every endpoint and says who can call it', async () => {
    const app = await buildApp({ config: testConfig() });
    const { operations } = (await app.inject('/docs/index.json')).json<OperationIndex>();
    expect(operations.length).toBeGreaterThan(400);
    const known = new Set(
      operations.map(({ method, path }) =>
        `${method} ${path.replace('/api/v2', '')}`.replace(/\{(\w+)\}/g, ':$1'),
      ),
    );
    // Registered only with a real database, which this suite does not have.
    const needsDatabase = /^\w+ \/auth\/(google|apple|callback\/\w+|reset-password\/:token)$/;
    // A renamed route must not leave its old title behind.
    const stale = Object.keys(TITLES).filter((key) => !known.has(key) && !needsDatabase.test(key));
    expect(stale).toEqual([]);
    for (const { title, path } of operations) {
      // e.g. "Suspend a", "Get status of a": a path the wording rules misread.
      expect(title, path).toMatch(/^[A-Z][a-z]+ \S/);
      expect(title, path).not.toMatch(/ (a|an|of|for)$| {2}| (a|an) (of|for) /);
    }

    const partner = (await app.inject('/docs/partner/openapi.json')).json<{
      paths: Record<string, Record<string, OpenApiOperation>>;
    }>();
    const update = partner.paths['/api/v2/events/{eventId}']?.patch;
    expect(update?.summary).toBe('Update an event');
    expect(update?.description).toContain('permission `event.update`');
    expect(update?.description).toContain('owner');
    await app.close();
  });

  it('asks for a login on auth routes that read the current session', async () => {
    const app = await buildApp({ config: testConfig() });
    const doc = (await app.inject('/docs/auth/openapi.json')).json<{
      paths: Record<string, Record<string, OpenApiOperation>>;
    }>();
    expect(doc.paths['/api/v2/auth/login']?.post?.security).toEqual([]);
    expect(doc.paths['/api/v2/auth/session']?.get?.security).toBeUndefined();
    expect(doc.paths['/api/v2/auth/change-password']?.post?.security).toBeUndefined();
    await app.close();
  });

  it('accepts writes from its own page only, and only while the docs are on', async () => {
    const post = (origin: string, host: string) => ({
      method: 'POST' as const,
      url: '/api/v2/checkout/quote',
      headers: { origin, host },
      payload: {},
    });
    const app = await buildApp({ config: testConfig() });
    expect((await app.inject(post('http://localhost:8080', 'localhost:8080'))).statusCode).not.toBe(
      403,
    );
    // A hostile domain pointed at this machine sends a matching Host header.
    expect((await app.inject(post('http://evil.test:8080', 'evil.test:8080'))).statusCode).toBe(
      403,
    );
    await app.close();

    const disabled = await buildApp({ config: testConfig({ API_DOCS_ENABLED: 'false' }) });
    expect(
      (await disabled.inject(post('http://localhost:8080', 'localhost:8080'))).statusCode,
    ).toBe(403);
    await disabled.close();
  });

  it('sends the bare server address to the reference', async () => {
    const app = await buildApp({ config: testConfig() });
    const root = await app.inject('/');
    expect(root.statusCode).toBe(302);
    expect(root.headers.location).toBe('/docs');
    await app.close();
  });

  it('shows what to type in the admin lookup', async () => {
    const app = await buildApp({ config: testConfig() });
    const doc = (await app.inject('/docs/admin/openapi.json')).json<{
      paths: Record<string, Record<string, OpenApiOperation & { description?: string }>>;
    }>();
    const lookup = doc.paths['/api/v2/admin/lookup']?.get;
    expect(lookup?.description).toContain('sky bar');
    expect(lookup?.parameters).toContainEqual(
      expect.objectContaining({
        name: 'q',
        in: 'query',
        description: expect.stringContaining('at least 3 characters'),
        schema: expect.objectContaining({ examples: expect.arrayContaining(['sky bar']) }),
      }),
    );
    await app.close();
  });

  it('rejects unknown categories and is off in production unless enabled', async () => {
    const app = await buildApp({ config: testConfig() });
    expect((await app.inject('/docs/nope')).statusCode).toBe(404);
    expect((await app.inject('/docs/nope/openapi.json')).statusCode).toBe(404);
    await app.close();

    const disabled = await buildApp({ config: testConfig({ API_DOCS_ENABLED: 'false' }) });
    expect((await disabled.inject('/docs')).statusCode).toBe(404);
    expect((await disabled.inject('/')).statusCode).toBe(404);
    await disabled.close();
  });
});

describe('titles and sections for a new route', () => {
  it.each([
    ['GET', '/api/v2/events/:eventId/photos', 'List photos of an event'],
    ['GET', '/api/v2/reviews/:reviewId', 'Get a review'],
    ['POST', '/api/v2/organizations/:organizationId/categories', 'Create a category'],
    ['POST', '/api/v2/reviews/:reviewId/approve', 'Approve a review'],
    ['POST', '/api/v2/events/:eventId/pause-messages', 'Pause messages for an event'],
    ['PATCH', '/api/v2/admin/users/:userId', 'Update a user'],
    ['DELETE', '/api/v2/venues/:venueId/photos/:photoId', 'Delete a photo of a venue'],
    ['GET', '/api/v2/admin/reviews/export.csv', 'Export reviews as CSV'],
  ])('%s %s → %s', (method, url, title) => {
    expect(titleFor(method, url)).toBe(title);
  });

  it('puts a known path in its section and a new one under its own name', () => {
    const partner = API_DOCS_CATEGORIES.find(({ slug }) => slug === 'partner');
    if (!partner) throw new Error('partner category missing');
    const section = (path: string) => groupFor(`/api/v2${path}`, partner);
    expect(section('/events/:eventId')).toBe('Events');
    expect(section('/events/:eventId/ticket-tiers/:tierId')).toBe('Tickets and pricing');
    expect(section('/organizations/:organizationId/payouts')).toBe('Finance and payouts');
    expect(section('/organizations/:organizationId/loyalty-points')).toBe('Loyalty points');
  });
});
