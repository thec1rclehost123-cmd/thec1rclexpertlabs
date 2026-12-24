import { buildV2ErrorResponse } from '@c1rcle/contracts';
import fp from 'fastify-plugin';

import { API_DOCS_CATEGORIES, OTHER_CATEGORY, categorize } from '../lib/api-docs/categories.js';
import {
  buildOpenApiDocument,
  countRoutes,
  openApiServers,
  type CollectedRoute,
} from '../lib/api-docs/openapi.js';
import { renderLandingPage, renderSwaggerPage } from '../lib/api-docs/pages.js';

import { getV2ValidationSchemas, type V2ValidationSchemas } from './validate-v2.js';

import type { FastifyInstance, FastifyReply, FastifyRequest } from 'fastify';

export interface ApiDocsOptions {
  version: string;
  buildSha: string;
}

const DOCS_PREFIX = '/docs';

/**
 * ─── API reference (`/docs`) ──────────────────────────────────────────────────
 * `/docs` lists one card per audience (Guest, Partner, Admin, …); each card
 * opens `/docs/:category`, a Swagger UI over `/docs/:category/openapi.json`.
 *
 * Nothing is hand-written: an `onRoute` hook records every route registered
 * after this plugin, and each route's inputs come from the Zod schemas its
 * `validateV2` preHandler already validates with. Register this BEFORE the
 * route manifest, or the routes it should list are already gone by.
 */
export default fp<ApiDocsOptions>(async (fastify: FastifyInstance, options) => {
  const routes: CollectedRoute[] = [];

  fastify.addHook('onRoute', (route) => {
    if (route.url.startsWith(DOCS_PREFIX) || route.url === '/' || route.url === '*') return;
    const preHandlers = [route.preHandler ?? []].flat();
    const schemas: V2ValidationSchemas = {};
    for (const handler of preHandlers) Object.assign(schemas, getV2ValidationSchemas(handler));
    for (const method of [route.method].flat()) {
      // Fastify adds a HEAD twin for every GET; it is noise in a reference.
      if (method === 'HEAD' || method === 'OPTIONS') continue;
      routes.push({ method, url: route.url, schemas });
    }
  });

  // Built once, on first request: every route is registered by then.
  const documents = new Map<string, unknown>();
  let visibleCategories: typeof API_DOCS_CATEGORIES | undefined;
  const categories = () => {
    visibleCategories ??= routes.some((route) => categorize(route.url) === OTHER_CATEGORY)
      ? [...API_DOCS_CATEGORIES, OTHER_CATEGORY]
      : API_DOCS_CATEGORIES;
    return visibleCategories;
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
    sendHtml(
      reply,
      renderLandingPage(
        categories().map((category) => ({ category, routeCount: countRoutes(category, routes) })),
        options,
      ),
    ),
  );

  fastify.get<{ Params: { category: string } }>(
    `${DOCS_PREFIX}/:category`,
    { preHandler },
    (request, reply) => {
      const category = categories().find((c) => c.slug === request.params.category);
      if (!category) return notFound(request, reply);
      return sendHtml(reply, renderSwaggerPage(category, categories()));
    },
  );

  fastify.get<{ Params: { category: string } }>(
    `${DOCS_PREFIX}/:category/openapi.json`,
    { preHandler },
    (request, reply) => {
      const category = categories().find((c) => c.slug === request.params.category);
      if (!category) return notFound(request, reply);
      let document = documents.get(category.slug);
      if (!document) {
        document = buildOpenApiDocument(category, routes, options);
        documents.set(category.slug, document);
      }
      // Absolute origin of this request (proxy-aware via trustProxy), so
      // Swagger's base path reads e.g. http://localhost:8080/ rather than "/".
      const baseUrl = `${request.protocol}://${request.host}/`;
      return reply
        .header('cache-control', 'no-store')
        .send({ ...(document as object), servers: openApiServers(baseUrl) });
    },
  );
});
