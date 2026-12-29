// Things a guest can add to their tickets. Sample prices. The server sells parking, cloakroom and merchandise.
export const EXTRAS = {
  signal: [
    { k: 'parking', n: 'Car parking', d: 'One car, from 8 PM to close', v: 200, max: 1 },
    { k: 'cloakroom', n: 'Cloakroom', d: 'One bag or jacket', v: 100, each: true },
    { k: 'merchandise', n: 'No Signal T-shirt', d: 'Pick your size at the club', v: 899, max: 4 },
  ],
};
// What was picked, as bill lines.
export const linesOf = (ev, on) =>
  (EXTRAS[ev] || [])
    .filter((x) => on && on[x.k])
    .map((x) => ({ k: x.k, n: on[x.k] + ' ' + x.n, q: on[x.k], v: on[x.k] * x.v }));
