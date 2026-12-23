import { z } from 'zod';

import {
  categorize,
  isPublicPath,
  isSessionPath,
  routeNote,
  stripApiPrefix,
  type ApiDocsCategory,
} from './categories.js';

import type { V2ValidationSchemas } from '../../plugins/validate-v2.js';

/** One registered route, as the `onRoute` collector saw it. */
export interface CollectedRoute {
  method: string;
  url: string;
  schemas: V2ValidationSchemas;
}

type JsonSchema = Record<string, unknown>;

interface OpenApiParameter {
  name: string;
  in: 'path' | 'query' | 'header';
  required: boolean;
  schema: JsonSchema;
  description?: string;
}

/**
 * Zod → JSON Schema (2020-12, which OpenAPI 3.1 uses as-is). `io: 'input'`
 * documents what a client sends, before transforms; anything Zod cannot express
 * (custom refinements, transforms) degrades to an unconstrained schema instead
 * of failing the whole document.
 */
function toJsonSchema(
  schema: z.ZodType | undefined,
  components: Record<string, JsonSchema>,
): JsonSchema | undefined {
  if (!schema) return undefined;
  let json: JsonSchema;
  try {
    json = z.toJSONSchema(schema, {
      io: 'input',
      unrepresentable: 'any',
      reused: 'inline',
      cycles: 'ref',
    });
  } catch {
    return {};
  }
  delete json.$schema;
  const defs = json.$defs as Record<string, JsonSchema> | undefined;
  if (!defs) return json;
  // Recursive schemas carry local `$defs`, which mean nothing once the schema
  // is embedded in an OpenAPI document: hoist them into `components.schemas`.
  delete json.$defs;
  let text = JSON.stringify({ json, defs });
  const renamed = Object.keys(defs).map((name) => {
    const target = `Recursive${Object.keys(components).length + 1}`;
    components[target] = {};
    text = text.replaceAll(`"#/$defs/${name}"`, `"#/components/schemas/${target}"`);
    return [name, target] as const;
  });
  const rewritten = JSON.parse(text) as { json: JsonSchema; defs: Record<string, JsonSchema> };
  for (const [name, target] of renamed) components[target] = rewritten.defs[name] ?? {};
  return rewritten.json;
}

/** Unwrap a top-level `allOf` of objects (intersections) into one property map. */
function objectShape(json: JsonSchema | undefined): {
  properties: Record<string, JsonSchema>;
  required: Set<string>;
} {
  const properties: Record<string, JsonSchema> = {};
  const required = new Set<string>();
  if (!json) return { properties, required };
  const parts = Array.isArray(json.allOf) ? (json.allOf as JsonSchema[]) : [json];
  for (const part of parts) {
    Object.assign(properties, (part.properties as Record<string, JsonSchema> | undefined) ?? {});
    for (const name of (part.required as string[] | undefined) ?? []) required.add(name);
  }
  return { properties, required };
}

function parametersFrom(
  json: JsonSchema | undefined,
  location: OpenApiParameter['in'],
): OpenApiParameter[] {
  const { properties, required } = objectShape(json);
  return Object.entries(properties).map(([name, schema]) => {
    const { description, ...rest } = schema;
    return {
      name,
      in: location,
      required: location === 'path' || required.has(name),
      schema: rest,
      ...(typeof description === 'string' ? { description } : {}),
    };
  });
}

/** Fastify `:param` (and `:a-:b`, regex `:id(\\d+)`) → OpenAPI `{param}`. */
function toOpenApiPath(url: string): { path: string; params: string[] } {
  const params: string[] = [];
  const path = url.replace(/:([A-Za-z0-9_]+)(\([^)]*\))?/g, (_match, name: string) => {
    params.push(name);
    return `{${name}}`;
  });
  return { path, params };
}

function humanize(segment: string): string {
  const words = segment.replace(/[-_.]+/g, ' ').trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/**
 * Group operations inside one document: by the first static path segment,
 * skipping the shared `/admin` and `/door` prefixes and, on partner routes, the
 * `/organizations/:organizationId` tenant prefix most of them share.
 */
function tagFor(url: string, category: ApiDocsCategory): string {
  const segments = stripApiPrefix(url)
    .split('/')
    .filter((segment) => segment !== '' && !segment.startsWith(':'));
  if (['admin', 'door'].includes(segments[0] ?? '') && segments.length > 1) segments.shift();
  if (category.slug === 'partner' && segments[0] === 'organizations' && segments.length > 1) {
    segments.shift();
  }
  return humanize(segments[0] ?? category.title);
}

function operationIdFor(method: string, path: string, used: Set<string>): string {
  const words = stripApiPrefix(path)
    .split(/[^A-Za-z0-9]+/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1));
  const base = `${method.toLowerCase()}${words.join('')}`;
  let id = base;
  for (let n = 2; used.has(id); n += 1) id = `${base}${n}`;
  used.add(id);
  return id;
}

const ERROR_RESPONSE_SCHEMA: JsonSchema = {
  type: 'object',
  description: 'Flat V2 error envelope (`buildV2ErrorResponse`).',
  properties: {
    status: { type: 'integer', examples: [404] },
    code: { type: 'string', examples: ['not_found'] },
    message: { type: 'string' },
    requestId: { type: 'string' },
    fieldErrors: {
      type: 'object',
      description: 'Present on 422: field path → messages.',
      additionalProperties: { type: 'array', items: { type: 'string' } },
    },
  },
  required: ['status', 'message', 'requestId'],
};

const errorResponse = (description: string) => ({
  description,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorResponse' } } },
});

export interface OpenApiInfo {
  version: string;
  buildSha: string;
  /** Full origin for the Servers default, e.g. `http://localhost:8080/`. */
  baseUrl?: string;
}

/** Build the OpenAPI 3.1 document for one category from the collected routes. */
export function buildOpenApiDocument(
  category: ApiDocsCategory,
  routes: readonly CollectedRoute[],
  info: OpenApiInfo,
): JsonSchema {
  const paths: Record<string, Record<string, unknown>> = {};
  const tags = new Set<string>();
  const usedOperationIds = new Set<string>();
  const schemas: Record<string, JsonSchema> = { ErrorResponse: ERROR_RESPONSE_SCHEMA };

  const sorted = [...routes]
    .filter((route) => categorize(route.url).slug === category.slug)
    .sort((a, b) => a.url.localeCompare(b.url) || a.method.localeCompare(b.method));

  for (const route of sorted) {
    const { path, params: pathParams } = toOpenApiPath(route.url);
    const method = route.method.toLowerCase();
    const tag = tagFor(route.url, category);
    tags.add(tag);

    const declaredPath = parametersFrom(toJsonSchema(route.schemas.params, schemas), 'path');
    const declaredNames = new Set(declaredPath.map((p) => p.name));
    const parameters: OpenApiParameter[] = [
      ...declaredPath.filter((p) => pathParams.includes(p.name)),
      // Path params the route reads without a params schema still have to be
      // declared, or Swagger UI cannot build the URL.
      ...pathParams
        .filter((name) => !declaredNames.has(name))
        .map((name) => ({ name, in: 'path' as const, required: true, schema: { type: 'string' } })),
      ...parametersFrom(toJsonSchema(route.schemas.querystring, schemas), 'query'),
      ...parametersFrom(toJsonSchema(route.schemas.headers, schemas), 'header'),
    ];

    const body = toJsonSchema(route.schemas.body, schemas);
    const validated = Object.values(route.schemas).some(Boolean);
    const isPublic =
      !isSessionPath(route.url) && (isPublicPath(route.url) || !category.authenticated);
    const note = routeNote(route.method, route.url);
    const noteResponses = Object.fromEntries(
      Object.entries(note?.responses ?? {}).map(([status, text]) => [status, errorResponse(text)]),
    );

    paths[path] ??= {};
    paths[path][method] = {
      tags: [tag],
      ...(note ? { summary: note.summary } : {}),
      ...(note?.description ? { description: note.description } : {}),
      operationId: operationIdFor(route.method, route.url, usedOperationIds),
      ...(parameters.length > 0 ? { parameters } : {}),
      ...(body
        ? { requestBody: { required: true, content: { 'application/json': { schema: body } } } }
        : {}),
      responses: {
        '200': { description: 'Success' },
        ...(isPublic ? {} : { '401': errorResponse('Not signed in') }),
        ...(isPublic ? {} : { '403': errorResponse('Not allowed') }),
        ...(validated ? { '422': errorResponse('Validation failed') } : {}),
        '429': errorResponse('Rate limited'),
        ...noteResponses,
        default: errorResponse('Error'),
      },
      ...(isPublic ? { security: [] } : {}),
    };
  }

  return {
    openapi: '3.1.0',
    info: {
      title: `C1RCLE ${category.title} API`,
      version: info.version,
      description: category.description,
      'x-build-sha': info.buildSha,
    },
    servers: openApiServers(info.baseUrl ?? '/'),
    tags: [...tags].sort().map((name) => ({ name })),
    paths,
    components: {
      schemas,
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          description: 'Better Auth session token (bearer plugin).',
        },
        cookieAuth: {
          type: 'apiKey',
          in: 'cookie',
          name: 'better-auth.session_token',
          description: 'Better Auth httpOnly session cookie, sent automatically by the browser.',
        },
        organizationContext: {
          type: 'apiKey',
          in: 'header',
          name: 'X-Organization-Id',
          description: 'Organization the call acts for, on org-scoped partner routes.',
        },
      },
    },
    security: [{ bearerAuth: [] }, { cookieAuth: [] }],
  };
}

/**
 * The "Servers" box in Swagger UI. `baseUrl` is the full origin the docs were
 * served from (e.g. `http://localhost:8080/`), so "Try it out" shows and calls
 * an absolute URL; it stays editable to call a different deployment.
 */
export function openApiServers(baseUrl: string) {
  return [
    {
      url: '{baseUrl}',
      description: 'Gateway origin; type another to call a different deployment.',
      variables: { baseUrl: { default: baseUrl } },
    },
  ];
}

export function countRoutes(category: ApiDocsCategory, routes: readonly CollectedRoute[]): number {
  return routes.filter((route) => categorize(route.url).slug === category.slug).length;
}
