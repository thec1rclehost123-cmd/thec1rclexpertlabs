import type { AdminListQuery, PageInfo } from '@c1rcle/contracts/client';
import type { ListSearchQuery, SearchedPage } from '@c1rcle/core/application';

/** The paging and search part of an admin list request, as the core services take it. */
export function listSearchQuery(query: AdminListQuery): ListSearchQuery {
  return { page: query.page, q: query.q, limit: query.limit, cursor: query.cursor ?? null };
}

export function listPageInfo(
  page: Pick<SearchedPage<unknown>, 'total' | 'nextCursor' | 'searchLimit'>,
  query: Pick<AdminListQuery, 'page' | 'limit'>,
): PageInfo {
  return {
    page: query.page ?? 1,
    pageSize: query.limit,
    total: page.total,
    hasNextPage: page.nextCursor !== null,
    ...(page.searchLimit === undefined ? {} : { searchLimit: page.searchLimit }),
  };
}

/** `?isActive=true` arrives as text; leaving it out means "don't filter". */
export function queryFlag(value: 'true' | 'false' | undefined): boolean | undefined {
  return value === undefined ? undefined : value === 'true';
}
