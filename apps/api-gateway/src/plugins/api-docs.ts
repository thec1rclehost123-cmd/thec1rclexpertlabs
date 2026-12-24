import { buildV2ErrorResponse } from '@c1rcle/contracts';
import fp from 'fastify-plugin';

import {
  API_DOCS_CATEGORIES,
  OTHER_CATEGORY,
  categorize,
  type ApiDocsCategory,
} from '../lib/api-docs/categories.js';
import {
  buildOpenApiDocument,
  buildOperationIndex,
  openApiServers,
  type CollectedRoute,
  type OperationIndex,
} from '../lib/api-docs/openapi.js';
import { renderLandingPage, renderSwaggerPage } from '../lib/api-docs/pages.js';

import { getRoutePermission } from './rbac.js';
import { getV2ValidationSchemas, type V2ValidationSchemas } from './validate-v2.js';

import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';

export interface ApiDocsOptions {
  version: string;
  buildSha: string;
}

const DOCS_PREFIX = '/docs';

/**
 * ─── API reference (`/docs`) ──────────────────────────────────────────────────
 * `/docs` searches every endpoint and lists one row per audience (Guest,
 * Partner, Admin, …); each opens `/docs/:category`, a Swagger UI over
 * `/docs/:category/openapi.json`. `/docs/index.json` is the list both pages use
 * to search and to notice that the API changed.
 *
 * It keeps itself up to date: an `onRoute` hook records every route registered
 * after this plugin, its inputs come from the Zod schemas its `validateV2`
 * preHandler validates with, who may call it from `requirePermission`, and its
 * title from its path. Register this BEFORE the route manifest, or the routes
 * it should list are already gone by.
 */
export default fp<ApiDocsOptions>(async (fastify: FastifyInstance, options) => {
  const routes: CollectedRoute[] = [];

  fastify.addHook('onRoute', (route) => {
    if (route.url.startsWith(DOCS_PREFIX) || route.url === '/' || route.url === '*') return;
    const preHandlers = [route.preHandler ?? []].flat();
    const schemas: V2ValidationSchemas = {};
    for (const handler of preHandlers) Object.assign(schemas, getV2ValidationSchemas(handler));
    const permission = preHandlers.map(getRoutePermission).find(Boolean);
    for (const method of [route.method].flat()) {
      // Fastify adds a HEAD twin for every GET; it is noise in a reference.
      if (method === 'HEAD' || method === 'OPTIONS') continue;
      routes.push({ method, url: route.url, schemas, permission });
    }
  });

  // Built once, on first request: every route is registered by then.
  const documents = new Map<string, ReturnType<typeof buildOpenApiDocument>>();
  let operationIndex: OperationIndex | undefined;
  let visibleCategories: typeof API_DOCS_CATEGORIES | undefined;
  const categories = () => {
    visibleCategories ??= routes.some((route) => categorize(route.url) === OTHER_CATEGORY)
      ? [...API_DOCS_CATEGORIES, OTHER_CATEGORY]
      : API_DOCS_CATEGORIES;
    return visibleCategories;
  };

  const documentFor = (category: ApiDocsCategory) => {
    let document = documents.get(category.slug);
    if (!document) {
      document = buildOpenApiDocument(category, routes, options);
      documents.set(category.slug, document);
    }
    return document;
  };
  const index = () => {
    operationIndex ??= buildOperationIndex(
      categories().map((category) => ({ category, document: documentFor(category) })),
    );
    return operationIndex;
  };

  const sendHtml = (reply: FastifyReply, html: string) =>
    reply
      .header('cache-control', 'no-store')
      .header('x-robots-tag', 'noindex')
      .type('text/html; charset=utf-8')
      .send(html);

  const notFound = (request: FastifyRequest, reply: FastifyReply) =>
    reply.status(404).send(
      buildV2ErrorResponse({
        status: 404,
        message: 'Unknown API reference category',
        requestId: request.id,
      }),
    );

  const preHandler = [fastify.rateLimit('PUBLIC_READ')];

  // Opening the bare server address in a browser lands on the reference.
  fastify.get('/', { preHandler }, (_request, reply) => reply.redirect(DOCS_PREFIX));

  fastify.get(DOCS_PREFIX, { preHandler }, (_request, reply) =>
    sendHtml(reply, renderLandingPage(categories(), index(), options)),
  );

  fastify.get(`${DOCS_PREFIX}/index.json`, { preHandler }, (_request, reply) =>
    reply.header('cache-control', 'no-store').send(index()),
  );

  fastify.get<{ Params: { category: string } }>(
    `${DOCS_PREFIX}/:category`,
    { preHandler },
    (request, reply) => {
      const category = categories().find((c) => c.slug === request.params.category);
      if (!category) return notFound(request, reply);
      return sendHtml(reply, renderSwaggerPage(category, categories(), index().revision));
    },
  );

  fastify.get<{ Params: { category: string } }>(
    `${DOCS_PREFIX}/:category/openapi.json`,
    { preHandler },
    (request, reply) => {
      const category = categories().find((c) => c.slug === request.params.category);
      if (!category) return notFound(request, reply);
      // Absolute origin of this request (proxy-aware via trustProxy), so
      // Swagger's base path reads e.g. http://localhost:8080/ rather than "/".
      const baseUrl = `${request.protocol}://${request.host}/`;
      return reply
        .header('cache-control', 'no-store')
        .send({ ...documentFor(category), servers: openApiServers(baseUrl) });
    },
  );
});
