import { describe, expect, it } from 'vitest';

import { buildApp } from '../app.js';
import { getGatewayConfig } from '../config/index.js';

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
  parameters?: { name: string; in: string }[];
  requestBody?: unknown;
  security?: unknown[];
}

describe('API reference (/docs)', () => {
  it('lists one card per audience and assigns every route to a category', async () => {
    const app = await buildApp({ config: testConfig() });
    const landing = await app.inject('/docs');
    expect(landing.statusCode).toBe(200);
    expect(landing.headers['content-type']).toContain('text/html');
    for (const slug of ['guest', 'partner', 'admin', 'door', 'auth', 'system']) {
      expect(landing.body).toContain(`href="/docs/${slug}"`);
    }
    // A route with no category would surface an "Other" card.
    expect(landing.body).not.toContain('href="/docs/other"');
    await app.close();
  });

  it('serves a Swagger page and a self-contained OpenAPI document per category', async () => {
    const app = await buildApp({ config: testConfig() });
    const page = await app.inject('/docs/guest');
    expect(page.statusCode).toBe(200);
    expect(page.body).toContain("url: '/docs/guest/openapi.json'");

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

  it('rejects unknown categories and is off in production unless enabled', async () => {
    const app = await buildApp({ config: testConfig() });
    expect((await app.inject('/docs/nope')).statusCode).toBe(404);
    expect((await app.inject('/docs/nope/openapi.json')).statusCode).toBe(404);
    await app.close();

    const disabled = await buildApp({ config: testConfig({ API_DOCS_ENABLED: 'false' }) });
    expect((await disabled.inject('/docs')).statusCode).toBe(404);
    await disabled.close();
  });
});
