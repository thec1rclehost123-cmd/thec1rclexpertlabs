/** The barcode drawn on ticket stubs. It is a picture, not a code that can be scanned. */
export function TicketBars({ width = 46 }: { readonly width?: number }) {
  const bars = [
    [0, 1],
    [3, 1],
    [6.5, 2],
    [10.5, 1],
    [13, 1],
    [15.5, 2],
    [20, 1.5],
    [23, 1],
    [26.5, 3],
    [31.5, 1.5],
    [34.5, 1],
    [37.5, 1],
    [40, 1.5],
    [43.5, 1],
  ] as const;
  return (
    <svg
      aria-hidden="true"
      width={width}
      height={(width * 32) / 46}
      viewBox="0 0 46 32"
      fill="#000"
      className="shrink-0"
    >
      {bars.map(([x, thickness]) => (
        <rect key={x} x={x} y="0" width={thickness} height="32" />
      ))}
    </svg>
  );
}
