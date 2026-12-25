import { ApiClient, ApiClientError } from '@c1rcle/api-client';
import { getClientEnv } from '@c1rcle/config';

import type { RequestOptions, TextRequestOptions } from '@c1rcle/api-client';
import type { ApiErrorCode } from '@c1rcle/types';

/**
 * One place that decides what a user reads when a failure carries no message
 * of its own. The gateway always explains itself in a JSON envelope, and those
 * messages are never touched here; this covers proxies, tunnels, timeouts and
 * contract mismatches, whose raw text is only useful to developers.
 */

export interface GatewayFailure {
  readonly code: ApiErrorCode;
  readonly message: string;
  readonly status: number;
}

export const SERVER_UNREACHABLE_MESSAGE =
  'Our server is not reachable right now. Please try again in a few minutes.';

/**
 * Describes a failed response whose body was not the gateway's envelope.
 *
 * A 404 (or a redirect / stray 2xx) without an envelope is an intermediary
 * answering for a gateway that is down, not a missing record, so it becomes a
 * 503 — otherwise an outage would render as "not found".
 */
export function describeUnreadableFailure(status: number): GatewayFailure {
  switch (status) {
    case 400:
    case 422:
      return {
        code: 'validation',
        message: 'Some details are not valid. Please check them and try again.',
        status,
      };
    case 401:
      return {
        code: 'unauthorized',
        message: 'Your session has expired. Please sign in again.',
        status,
      };
    case 403:
      return { code: 'forbidden', message: 'You do not have permission to do this.', status };
    case 409:
      return {
        code: 'conflict',
        message: 'This was changed somewhere else. Please refresh and try again.',
        status,
      };
    case 413:
      return {
        code: 'unknown',
        message: 'This file is too large. Please choose a smaller one.',
        status,
      };
    case 429:
      return {
        code: 'rate_limited',
        message: 'Too many requests. Please wait a moment and try again.',
        status,
      };
    default:
      return {
        code: 'server',
        message: SERVER_UNREACHABLE_MESSAGE,
        status: status >= 500 ? status : 503,
      };
  }
}

/** The API client's placeholder when an error response had no message. */
const NO_MESSAGE = /^Request failed with status \d+\.$/;

/** Swaps the API client's developer-facing messages for readable ones. */
export function toFriendlyApiError(error: ApiClientError): ApiClientError {
  let next: Partial<GatewayFailure>;
  if (error.code === 'timeout') {
    next = { message: 'The server is taking too long to respond. Please try again.' };
  } else if (error.code === 'parse') {
    next = { message: 'We received an unexpected response from the server. Please try again.' };
  } else if (error.status !== undefined && NO_MESSAGE.test(error.message)) {
    next = describeUnreadableFailure(error.status);
  } else {
    return error;
  }
  return new ApiClientError(
    {
      code: next.code ?? error.code,
      message: next.message ?? error.message,
      status: next.status ?? error.status,
      requestId: error.requestId,
      fieldErrors: error.fieldErrors,
      retryAfterMs: error.retryAfterMs,
    },
    { cause: error },
  );
}

function rethrowFriendly(error: unknown): never {
  throw error instanceof ApiClientError ? toFriendlyApiError(error) : error;
}

/** `get`/`post`/`put`/`patch`/`delete` all go through `request`. */
class PartnerApiClient extends ApiClient {
  public override request<T>(options: RequestOptions<T>): Promise<T> {
    return super.request(options).catch(rethrowFriendly);
  }

  public override fetchText(options: TextRequestOptions): Promise<string> {
    return super.fetchText(options).catch(rethrowFriendly);
  }
}

/** Drop-in for `@c1rcle/api-client`'s factory; every client in this app uses it. */
export function createPartnerApiClient(
  overrides: Partial<ConstructorParameters<typeof ApiClient>[0]> = {},
): ApiClient {
  return new PartnerApiClient({ baseUrl: getClientEnv().NEXT_PUBLIC_API_BASE_URL, ...overrides });
}
