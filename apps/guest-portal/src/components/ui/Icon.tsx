import type { ReactNode } from 'react';

/** The line icons of the guest design, at their drawn sizes. */
const icons = {
  heart: {
    size: 22,
    stroke: 1.8,
    shape: (
      <>
        <path d="M12 20S4 15 4 9a4 4 0 0 1 8-1.500A4 4 0 0 1 20 9c0 6-8 11-8 11z" />
      </>
    ),
  },
  share: {
    size: 22,
    stroke: 1.8,
    shape: (
      <>
        <path d="M12 15V3M8 7l4-4 4 4M5 12v8h14v-8" />
      </>
    ),
  },
  dots: {
    size: 22,
    stroke: 1.8,
    shape: (
      <>
        <path d="M5 12h.01M12 12h.01M19 12h.01" strokeWidth="3" />
      </>
    ),
  },
  flag: {
    size: 21,
    stroke: 1.8,
    shape: (
      <>
        <path d="M6 21V4h11l-2 4 2 4H6" />
      </>
    ),
  },
  pin: {
    size: 22,
    stroke: 1.8,
    shape: (
      <>
        <path d="M12 21s-7-6-7-11.500a7 7 0 0 1 14 0C19 15 12 21 12 21z" />
        <circle cx="12" cy="9.500" r="2.500" />
      </>
    ),
  },
  calendar: {
    size: 22,
    stroke: 1.8,
    shape: (
      <>
        <rect x="4" y="5.500" width="16" height="14.500" rx="3" />
        <path d="M4 10h16M8.500 3.500v4M15.500 3.500v4" />
      </>
    ),
  },
  back: {
    size: 22,
    stroke: 1.8,
    shape: (
      <>
        <path d="M15 5l-7 7 7 7" />
      </>
    ),
  },
  clock: {
    size: 22,
    stroke: 1.8,
    shape: (
      <>
        <circle cx="12" cy="12" r="8" />
        <path d="M12 7.500V12l3 2" />
      </>
    ),
  },
  tick: {
    size: 16,
    stroke: 3,
    shape: (
      <>
        <path d="M5 12.5l4.5 4.5L19 7.500" />
      </>
    ),
  },
  down: {
    size: 18,
    stroke: 2.2,
    shape: (
      <>
        <path d="M6 9l6 6 6-6" />
      </>
    ),
  },
  next: {
    size: 18,
    stroke: 2,
    shape: (
      <>
        <path d="M9 5l7 7-7 7" />
      </>
    ),
  },
  close: {
    size: 22,
    stroke: 1.8,
    shape: (
      <>
        <path d="M6 6l12 12M18 6L6 18" />
      </>
    ),
  },
  search: {
    size: 22,
    stroke: 1.8,
    shape: (
      <>
        <circle cx="11" cy="11" r="6.500" />
        <path d="M16 16l4.500 4.500" />
      </>
    ),
  },
  plus: {
    size: 22,
    stroke: 2,
    shape: (
      <>
        <path d="M12 5v14M5 12h14" />
      </>
    ),
  },
  minus: {
    size: 22,
    stroke: 2,
    shape: (
      <>
        <path d="M5 12h14" />
      </>
    ),
  },
  send: {
    size: 22,
    stroke: 1.8,
    shape: (
      <>
        <path d="M4 12h15M13 6l6 6-6 6" />
      </>
    ),
  },
  link: {
    size: 22,
    stroke: 1.8,
    shape: (
      <>
        <path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.700-5.700l-1.200 1.200M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.700 5.700l1.200-1.200" />
      </>
    ),
  },
  wallet: {
    size: 22,
    stroke: 1.8,
    shape: (
      <>
        <rect x="3.500" y="6" width="17" height="13" rx="3" />
        <path d="M3.500 10.500h17M15 15h2" />
      </>
    ),
  },
  qr: {
    size: 22,
    stroke: 1.8,
    shape: (
      <>
        <path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M7 12h10" />
      </>
    ),
  },
  list: {
    size: 22,
    stroke: 1.8,
    shape: (
      <>
        <path d="M8.500 6.500H20M8.500 12H20M8.500 17.500H20M4 6.500h.010M4 12h.010M4 17.500h.010" />
      </>
    ),
  },
  plan: {
    size: 22,
    stroke: 1.8,
    shape: (
      <>
        <rect x="4" y="4" width="16" height="16" rx="3" />
        <path d="M4 14h7v6M14 4v6h6" />
      </>
    ),
  },
} as const satisfies Record<string, { size: number; stroke: number; shape: ReactNode }>;

export type IconName = keyof typeof icons;

export function Icon({
  name,
  size,
  filled = false,
}: {
  readonly name: IconName;
  readonly size?: number;
  readonly filled?: boolean;
}) {
  const icon = icons[name];
  return (
    <svg
      aria-hidden="true"
      width={size ?? icon.size}
      height={size ?? icon.size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={icon.stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="block shrink-0"
    >
      {icon.shape}
    </svg>
  );
}
