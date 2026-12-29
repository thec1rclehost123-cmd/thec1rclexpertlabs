/** The line icons drawn for the event page, at the design's exact shapes. */
const paths = {
  heart: 'M12 20S4 15 4 9a4 4 0 0 1 8-1.5A4 4 0 0 1 20 9c0 6-8 11-8 11z',
  share: 'M12 15V3M8 7l4-4 4 4M5 12v8h14v-8',
  pin: 'M12 21s-7-6-7-11.5a7 7 0 0 1 14 0C19 15 12 21 12 21zM14.5 9.5a2.5 2.5 0 1 1-5 0a2.5 2.5 0 0 1 5 0z',
  calendar:
    'M7 5.5h10a3 3 0 0 1 3 3V17a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V8.5a3 3 0 0 1 3-3zM4 10h16M8.5 3.5v4M15.5 3.5v4',
  down: 'M6 9l6 6 6-6',
  next: 'M9 5l7 7-7 7',
  back: 'M15 5l-7 7 7 7',
  close: 'M6 6l12 12M18 6L6 18',
  clock: 'M20 12a8 8 0 1 1-16 0a8 8 0 0 1 16 0zM12 7.500V12l3 2',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  tick: 'M5 12.5l4.5 4.5L19 7.500',
  people:
    'M12 11a3.5 3.5 0 1 1-7 0a3.5 3.5 0 0 1 7 0zM2.5 20c.6-3 2.700-4.500 6-4.500s5.400 1.500 6 4.500M15.500 7.700a3.200 3.200 0 1 1 1.200 6.200M18 15.800c2 .5 3.100 1.900 3.500 4.200',
} as const;

export function EventIcon({
  name,
  size = 22,
  filled = false,
}: {
  readonly name: keyof typeof paths;
  readonly size?: number;
  readonly filled?: boolean;
}) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={filled ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth={name === 'down' || name === 'next' ? 2.2 : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="shrink-0"
    >
      <path d={paths[name]} />
    </svg>
  );
}
