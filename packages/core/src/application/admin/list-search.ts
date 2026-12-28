import { matchesText } from './lookup-search.js';

import type { Page, PaginationQuery } from '../../domain/ports/repositories.js';

/** Records read for one search or filter (Firestore has no substring query). */
export const LIST_SCAN_LIMIT = 1000;

export interface ListSearchQuery extends PaginationQuery {
  /** 1-based page number; wins over `cursor`. */
  page?: number | undefined;
  /** Text typed into the list's search box. */
  q?: string | undefined;
}

export interface SearchedPage<TItem> extends Page<TItem> {
  /** Set when more records exist than one search reads: only this many were searched. */
  searchLimit?: number;
}

type SearchText<TItem> = (item: TItem) => readonly (string | null | undefined)[];

/** Filters records already in memory, keeps their order, and returns the requested page. */
export function searchItems<TItem>(
  items: readonly TItem[],
  query: ListSearchQuery,
  searchText: SearchText<TItem>,
  filter?: (item: TItem) => boolean,
): Page<TItem> {
  const q = query.q?.trim() ?? '';
  const matches = items.filter(
    (item) => (filter?.(item) ?? true) && (q === '' || matchesText(searchText(item), q)),
  );
  const start = ((query.page ?? 1) - 1) * query.limit;
  const end = start + query.limit;
  return {
    items: matches.slice(start, end),
    total: matches.length,
    nextCursor: end < matches.length ? String(end) : null,
  };
}

/**
 * One page of an admin list. Without a search or filter it is a plain page
 * read; with one, up to `LIST_SCAN_LIMIT` records are read and matched in code.
 */
export async function searchList<TItem>(
  query: ListSearchQuery,
  load: (page: PaginationQuery) => Promise<Page<TItem>>,
  searchText: SearchText<TItem>,
  filter?: (item: TItem) => boolean,
): Promise<SearchedPage<TItem>> {
  if (!query.q?.trim() && filter === undefined) {
    return load(
      query.page === undefined
        ? { limit: query.limit, cursor: query.cursor ?? null }
        : { limit: query.limit, offset: (query.page - 1) * query.limit },
    );
  }
  const scanned = await load({ limit: LIST_SCAN_LIMIT, cursor: null });
  return {
    ...searchItems(scanned.items, query, searchText, filter),
    ...(scanned.nextCursor === null ? {} : { searchLimit: scanned.items.length }),
  };
}
