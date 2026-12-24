import type { CountryOption } from '../types/login.types';

/** Dial code + national digits (a leading trunk `0` dropped) → E.164, or null. */
export function toE164(
  countries: readonly CountryOption[],
  country: string,
  phone: string,
): string | null {
  const dialCode = countries.find((c) => c.code === country)?.dialCode;
  const digits = phone.replace(/\D/g, '').replace(/^0+/, '');
  if (dialCode === undefined || digits.length < 6) return null;
  const e164 = `${dialCode}${digits}`;
  return /^\+[1-9]\d{7,14}$/.test(e164) ? e164 : null;
}
