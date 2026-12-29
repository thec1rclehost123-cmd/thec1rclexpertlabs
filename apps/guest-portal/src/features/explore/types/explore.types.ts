import type { EventDto } from '@c1rcle/contracts';

export interface ExploreMoney {
  amountPaise: number;
  currency: 'INR';
}

export interface ExploreEvent {
  id: string;
  slug: string;
  title: string;
  category: string;
  image: string;
  startsAt: string;
  eventStatus?: EventDto['status'];
  venueId: string | null;
  venueSlug: string | null;
  venue: string;
  city: string;
  cityKey: string;
  price: ExploreMoney | null;
  /** Null prices are free only when the public event DTO explicitly says so. */
  isFree?: boolean;
  summary?: string;
  availability: 'available' | 'sold-out' | 'unavailable';
  salesStatus?:
    | 'on_sale'
    | 'sold_out'
    | 'sales_paused'
    | 'ended'
    | 'cancelled'
    | 'postponed'
    | 'not_yet_available'
    | 'temporarily_held';
  availableQuantity: number | null;
  badge?: 'Trending' | 'Live';
}

export interface ExploreCity {
  label: string;
  value: string;
}

export type ExploreSort = 'soonest' | 'newest' | 'price-low';
export type ExploreDateFilter = 'any' | 'today' | 'weekend' | 'nye';

export interface ExploreFilters {
  search: string;
  city: string;
  category: string;
  date: ExploreDateFilter;
  sort: ExploreSort;
  free?: boolean;
}
