import { createHash } from 'node:crypto';

import { z } from 'zod';

import { ROLE_PERMISSIONS, type Permission } from '../../plugins/rbac.js';

import {
  categorize,
  groupFor,
  isPublicPath,
  isSessionPath,
  routeNote,
  stripApiPrefix,
  type ApiDocsCategory,
} from './categories.js';
import { titleFor } from './titles.js';

import type { V2ValidationSchemas } from '../../plugins/validate-v2.js';

/** One registered route, as the `onRoute` collector saw it. */
export interface CollectedRoute {
  method: string;
  url: string;
  schemas: V2ValidationSchemas;
  permission?: Permission | undefined;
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

/** Realistic sample values, by field name, for the request body Swagger fills in. */
const EXAMPLES: Readonly<Record<string, unknown>> = {
  address: '12 MG Road, Pune 411001',
  city: 'Pune',
  code: '123456',
  contactPerson: 'Asha Rao',
  currency: 'INR',
  description: 'Live music and dinner',
  displayName: 'Asha Rao',
  email: 'asha@example.com',
  legalName: 'Blue Room Hospitality',
  name: 'Blue Room',
  newPassword: 'Str0ng@Pass',
  password: 'Str0ng@Pass',
  phone: '9876543210',
  phoneNumber: '+919876543210',
  reason: 'Requested by the customer',
  slug: 'blue-room',
  title: 'Saturday Night Live',
};

/** Adds `EXAMPLES` to matching fields, except where the schema would refuse one. */
function addExamples(json: unknown): void {
  if (typeof json !== 'object' || json === null) return;
  if (Array.isArray(json)) {
    json.forEach(addExamples);
    return;
  }
  const schema = json as JsonSchema;
  for (const [name, field] of Object.entries((schema.properties as object | undefined) ?? {})) {
    const property = field as JsonSchema;
    const example = /[a-z]Id$/.test(name) ? `${name.slice(0, -2)}_123` : EXAMPLES[name];
    if (property.type !== 'string' || typeof example !== 'string') continue;
    if (['examples', 'enum', 'const', 'default'].some((key) => key in property)) continue;
    const { pattern, minLength = 0, maxLength = Infinity } = property as Record<string, never>;
    const fits =
      example.length >= minLength &&
      example.length <= maxLength &&
      (pattern === undefined || new RegExp(pattern).test(example));
    if (fits) property.examples = [example];
  }
  Object.values(schema).forEach(addExamples);
}

/** What the headers and paging inputs mean; the schemas only carry their format. */
const PARAMETER_HELP: Readonly<Record<string, string>> = {
  'x-organization-id': 'The organization you are working in.',
  'idempotency-key':
    'Any unique text. Sending the same key again returns the first result instead of running the action twice.',
  'if-match':
    'The `version` you last read. The change is refused if someone else updated the item first.',
  'x-scanner-session-token': 'The token you get from "Start a door session".',
  cursor: 'Where the next page starts. Leave empty for the first page.',
  limit: 'How many items to return.',
};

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
    const { description = PARAMETER_HELP[name], ...rest } = schema;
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

interface OpenApiOperation {
  tags: string[];
  summary: string;
  operationId: string;
  parameters?: OpenApiParameter[];
  requestBody?: unknown;
  security?: unknown;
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

/** One plain sentence on who may call a route, from what the route declares. */
function accessNote(route: CollectedRoute, category: ApiDocsCategory, isPublic: boolean): string {
  if (stripApiPrefix(route.url).startsWith('/webhooks/')) {
    return '**Who can call it:** only the payment provider. Calls without a valid signature are refused.';
  }
  if (isPublic) return '**Who can call it:** anyone, no login needed.';
  const { permission } = route;
  if (permission) {
    const roles = Object.entries(ROLE_PERMISSIONS)
      .filter(([, permissions]) => permissions.includes(permission))
      .map(([role]) => role.replaceAll('_', ' '));
    return `**Who can call it:** organization members with the role ${roles.join(', ')} (permission \`${permission}\`).`;
  }
  return category.slug === 'admin'
    ? '**Who can call it:** a signed-in platform admin.'
    : '**Who can call it:** a signed-in user.';
}

const METHOD_ORDER = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

/** Build the OpenAPI 3.1 document for one category from the collected routes. */
export function buildOpenApiDocument(
  category: ApiDocsCategory,
  routes: readonly CollectedRoute[],
  info: OpenApiInfo,
): JsonSchema {
  const paths: Record<string, Record<string, unknown>> = {};
  const tags = new Map<string, number>();
  const usedOperationIds = new Set<string>();
  const schemas: Record<string, JsonSchema> = { ErrorResponse: ERROR_RESPONSE_SCHEMA };

  const sorted = [...routes]
    .filter((route) => categorize(route.url).slug === category.slug)
    .sort(
      (a, b) =>
        a.url.localeCompare(b.url) ||
        METHOD_ORDER.indexOf(a.method) - METHOD_ORDER.indexOf(b.method),
    );

  for (const route of sorted) {
    const { path, params: pathParams } = toOpenApiPath(route.url);
    const method = route.method.toLowerCase();
    const tag = groupFor(route.url, category);
    tags.set(tag, (tags.get(tag) ?? 0) + 1);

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
    addExamples(body);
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
      summary: note?.summary ?? titleFor(route.method, route.url),
      description: [note?.description, accessNote(route, category, isPublic)]
        .filter(Boolean)
        .join('\n\n'),
      operationId: operationIdFor(route.method, route.url, usedOperationIds),
      ...(parameters.length > 0 ? { parameters } : {}),
      ...(body
        ? { requestBody: { required: true, content: { 'application/json': { schema: body } } } }
        : {}),
      responses: {
        // Which of 200, 201 and 204 a route answers with is not declared anywhere.
        '2XX': { description: 'Success' },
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
    tags: [...Object.keys(category.groups), ...[...tags.keys()].sort()]
      .filter((name, index, names) => tags.has(name) && names.indexOf(name) === index)
      .map((name) => ({ name, description: `${tags.get(name)}` })),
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

export interface OperationIndexEntry {
  method: string;
  path: string;
  title: string;
  category: string;
  group: string;
  /** Opens this operation on its category's Swagger page. */
  href: string;
  /** Changes when the inputs or the login requirement change. */
  hash: string;
}

export interface OperationIndex {
  /** Changes when any operation is added, removed or changed. */
  revision: string;
  operations: OperationIndexEntry[];
}

const shortHash = (value: unknown) =>
  createHash('sha256').update(JSON.stringify(value)).digest('hex').slice(0, 12);

/** Every operation in one list: what `/docs` searches and compares between visits. */
export function buildOperationIndex(
  documents: readonly { category: ApiDocsCategory; document: JsonSchema }[],
): OperationIndex {
  const operations = documents.flatMap(({ category, document }) =>
    Object.entries(document.paths as Record<string, Record<string, OpenApiOperation>>).flatMap(
      ([path, methods]) =>
        Object.entries(methods).map(([method, operation]) => {
          const group = operation.tags[0] ?? category.title;
          return {
            method: method.toUpperCase(),
            path,
            title: operation.summary,
            category: category.title,
            group,
            href: `/docs/${category.slug}#/${encodeURIComponent(group)}/${operation.operationId}`,
            hash: shortHash([
              operation.parameters?.map(({ description: _description, ...rest }) => rest),
              operation.requestBody,
              operation.security,
            ]),
          };
        }),
    ),
  );
  return { revision: shortHash(operations), operations };
}
