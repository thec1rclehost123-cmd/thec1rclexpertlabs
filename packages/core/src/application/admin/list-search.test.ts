import { describe, expect, it, vi } from 'vitest';

import { LIST_SCAN_LIMIT, searchList } from './list-search.js';

import type { ListSearchQuery } from './list-search.js';
import type { PaginationQuery } from '../../domain/ports/repositories.js';

function storage(names: string[]) {
  return vi.fn(async (query: PaginationQuery) => {
    const start = query.offset ?? Number(query.cursor ?? 0);
    const end = start + query.limit;
    return {
      items: names.slice(start, end),
      total: names.length,
      nextCursor: end < names.length ? String(end) : null,
    };
  });
}
const run = (
  load: ReturnType<typeof storage>,
  query: ListSearchQuery,
  filter?: (name: string) => boolean,
) => searchList(query, load, (name) => [name], filter);

describe('searchList', () => {
  it('reads only the requested page when nothing is searched', async () => {
    const load = storage(['a', 'b', 'c', 'd', 'e']);
    expect(await run(load, { limit: 2, page: 2, q: '  ' })).toEqual({
      items: ['c', 'd'],
      total: 5,
      nextCursor: '4',
    });
    expect(load).toHaveBeenCalledExactlyOnceWith({ limit: 2, offset: 2 });
  });

  it('still follows a cursor when no page is given', async () => {
    const page = await run(storage(['a', 'b', 'c']), { limit: 2, cursor: '2' });
    expect(page.items).toEqual(['c']);
  });

  it('pages through the matches, in list order, with the matched total', async () => {
    const load = storage(['Blue 3', 'Red', 'Blue 1', 'Blue 2']);
    expect(await run(load, { limit: 2, page: 1, q: 'blue' })).toEqual({
      items: ['Blue 3', 'Blue 1'],
      total: 3,
      nextCursor: '2',
    });
    expect((await run(load, { limit: 2, page: 2, q: 'blue' })).items).toEqual(['Blue 2']);
  });

  it('applies the filter and the search together', async () => {
    const page = await run(
      storage(['Blue 1', 'Blue 2', 'Red 2']),
      { limit: 10, q: 'blue' },
      (name) => name.endsWith('2'),
    );
    expect(page).toEqual({ items: ['Blue 2'], total: 1, nextCursor: null });
  });

  it('says how many records were searched when it could not search them all', async () => {
    const names = Array.from({ length: LIST_SCAN_LIMIT + 1 }, (_, index) => `n${String(index)}`);
    expect((await run(storage(names), { limit: 1, q: 'n1' })).searchLimit).toBe(LIST_SCAN_LIMIT);
    expect((await run(storage(names.slice(1)), { limit: 1, q: 'n1' })).searchLimit).toBeUndefined();
  });
});
