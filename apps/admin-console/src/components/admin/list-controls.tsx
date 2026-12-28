'use client';

import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { opaqueIdSchema, type PageInfo } from '@c1rcle/contracts';
import { useDebouncedValue } from '@c1rcle/hooks';
import { Button, TextField } from '@c1rcle/ui';

/** The gateway rejects a longer search. */
const MAX_SEARCH_LENGTH = 200;
const PAGE_SIZE = 20;

/**
 * Search, filters and page number for one server-side list.
 *
 * `params` goes straight into the list request and its query key. A filter
 * set to '' means "no filter" and is not sent. Changing the search or a
 * filter returns to page 1 in the same render, so page 7 of the old results
 * is never requested with the new search.
 *
 * Opening a page with `?q=` (Lookup links do) starts with that search and no
 * filters, so the default filter cannot hide the record being opened.
 */
export function useListControls<TKey extends string>(
  initialFilters: Record<TKey, string>,
  { fromUrl = true }: { readonly fromUrl?: boolean } = {},
) {
  const urlSearch = useSearchParams().get('q') ?? '';
  const initialSearch = fromUrl ? urlSearch : '';
  const [search, setSearch] = useState(initialSearch);
  const [filters, setFilters] = useState<Record<TKey, string>>(() =>
    initialSearch === ''
      ? initialFilters
      : (Object.fromEntries(Object.keys(initialFilters).map((key) => [key, ''])) as Record<
          TKey,
          string
        >),
  );
  const q = useDebouncedValue(search.trim());
  // The page belongs to one search; a page saved for another counts as 1.
  const [position, setPosition] = useState({ page: 1, q });
  const page = position.q === q ? position.page : 1;

  return {
    search,
    setSearch,
    filters,
    setFilter: (key: TKey, value: string) => {
      setFilters((current) => ({ ...current, [key]: value }));
      setPosition({ page: 1, q });
    },
    page,
    setPage: (next: number) => {
      setPosition({ page: next, q });
    },
    /** True when an empty result may only mean "nothing matches this view". */
    isNarrowed: q !== '' || page > 1 || Object.values(filters).some((value) => value !== ''),
    params: { ...filters, q, page, limit: PAGE_SIZE },
  };
}

interface Controls {
  readonly search: string;
  readonly setSearch: (value: string) => void;
  readonly page: number;
  readonly setPage: (page: number) => void;
}

interface FilterControls<TKey extends string> extends Controls {
  readonly filters: Record<TKey, string>;
  readonly setFilter: (key: TKey, value: string) => void;
}

export interface ListFilter<TKey extends string> {
  readonly key: TKey;
  readonly label: string;
  /** Choices for a dropdown. Leave out for an exact-ID box. */
  readonly options?: readonly { readonly value: string; readonly label: string }[];
  /** False when the options already include their own "all" choice. */
  readonly allowAny?: boolean;
}

export const YES_NO_OPTIONS = [
  { value: 'true', label: 'Yes' },
  { value: 'false', label: 'No' },
] as const;

/** Dropdown choices from a status → label map. */
export function labelOptions(labels: Readonly<Record<string, string>>) {
  return Object.entries(labels).map(([value, label]) => ({ value, label }));
}

/** Search box, filters and total count shown above a list. */
export function ListToolbar<TKey extends string>({
  controls,
  pageInfo,
  filters = [],
  placeholder,
  searchLabel = 'Search',
}: {
  readonly controls: FilterControls<TKey>;
  readonly pageInfo: PageInfo | undefined;
  readonly filters?: readonly ListFilter<TKey>[];
  /** What the search covers, e.g. "Name, city or ID". */
  readonly placeholder: string;
  readonly searchLabel?: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-end gap-3">
        <TextField
          label={searchLabel}
          type="search"
          value={controls.search}
          onChange={(event) => {
            controls.setSearch(event.target.value);
          }}
          placeholder={placeholder}
          maxLength={MAX_SEARCH_LENGTH}
          autoComplete="off"
          className="w-80 max-w-full"
        />
        {filters.map((filter) =>
          filter.options === undefined ? (
            <IdFilter
              // A value set from elsewhere replaces what was typed.
              key={`${filter.key}:${controls.filters[filter.key]}`}
              label={filter.label}
              value={controls.filters[filter.key]}
              onApply={(value) => {
                controls.setFilter(filter.key, value);
              }}
            />
          ) : (
            <label key={filter.key} className="flex flex-col gap-1.5 text-sm font-medium">
              {filter.label}
              <select
                value={controls.filters[filter.key]}
                onChange={(event) => {
                  controls.setFilter(filter.key, event.target.value);
                }}
                className="h-10 rounded-md border border-input bg-background px-3 text-sm font-normal text-foreground"
              >
                {filter.allowAny === false ? null : <option value="">All</option>}
                {filter.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          ),
        )}
      </div>
      {pageInfo === undefined ? null : (
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {pageInfo.total.toLocaleString('en-IN')} {pageInfo.total === 1 ? 'result' : 'results'}
          {pageInfo.searchLimit === undefined
            ? null
            : ` · Only the first ${pageInfo.searchLimit.toLocaleString('en-IN')} records were searched.`}
        </p>
      )}
    </div>
  );
}

/** Exact-match filter: applied on Enter or Apply, once it is a possible ID. */
function IdFilter({
  label,
  value,
  onApply,
}: {
  readonly label: string;
  readonly value: string;
  readonly onApply: (value: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  const [invalid, setInvalid] = useState(false);
  return (
    <form
      className="flex items-end gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        const next = draft.trim();
        const valid = next === '' || opaqueIdSchema.safeParse(next).success;
        setInvalid(!valid);
        if (valid) {
          onApply(next);
        }
      }}
    >
      <TextField
        label={label}
        value={draft}
        onChange={(event) => {
          setDraft(event.target.value);
          setInvalid(false);
        }}
        placeholder="Paste the full ID"
        autoComplete="off"
        className="w-52"
        {...(invalid ? { error: 'This is not a valid ID.' } : {})}
      />
      <Button type="submit" size="sm" variant="outline" aria-label={`Apply ${label}`}>
        Apply
      </Button>
    </form>
  );
}

/** Previous / Next below a list. Hidden while everything fits on one page. */
export function ListPager({
  controls,
  pageInfo,
  isUpdating = false,
}: {
  readonly controls: Pick<Controls, 'page' | 'setPage'>;
  readonly pageInfo: PageInfo | undefined;
  /** True while the rows on screen still belong to the previous request. */
  readonly isUpdating?: boolean;
}) {
  if (pageInfo === undefined || (controls.page === 1 && !pageInfo.hasNextPage)) {
    return null;
  }
  const pageCount = Math.max(1, Math.ceil(pageInfo.total / pageInfo.pageSize));
  return (
    <nav aria-label="Pages" className="flex items-center justify-end gap-3">
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={controls.page <= 1 || isUpdating}
        onClick={() => {
          controls.setPage(controls.page - 1);
        }}
      >
        Previous
      </Button>
      <span className="text-xs text-muted-foreground" aria-live="polite">
        Page {controls.page} of {Math.max(pageCount, controls.page)}
      </span>
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={!pageInfo.hasNextPage || isUpdating}
        onClick={() => {
          controls.setPage(controls.page + 1);
        }}
      >
        Next
      </Button>
    </nav>
  );
}
