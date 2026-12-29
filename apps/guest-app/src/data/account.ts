/** Checks for the log in and sign up fields. The server checks them again. */

export const isEmail = (text: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text.trim());

/** "9 4 2001" typed as digits becomes "09/04/2001". */
export const typeDate = (text: string): string => {
  const d = text.replace(/\D/g, '').slice(0, 8);
  return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('/');
};

/** Reads "09/04/2001" (day first). Null when there is no such day. */
export const readDate = (text: string): Date | null => {
  const parts = /^(\d\d)\/(\d\d)\/(\d{4})$/.exec(text);
  if (!parts) return null;
  const [day, month, year] = parts.slice(1).map(Number) as [number, number, number];
  const date = new Date(year, month - 1, day);
  const real = date.getDate() === day && date.getMonth() === month - 1 && year > 1900;
  return real && date < new Date() ? date : null;
};

export const isAdult = (born: Date, today = new Date()): boolean =>
  new Date(born.getFullYear() + 18, born.getMonth(), born.getDate()) <= today;

export const typePhone = (text: string): string => {
  const d = text.replace(/\D/g, '').slice(-10);
  return d.length > 5 ? `${d.slice(0, 5)} ${d.slice(5)}` : d;
};
