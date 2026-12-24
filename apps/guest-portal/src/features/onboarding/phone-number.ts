/** Adds India's country code to a bare local mobile number; other input is only tidied. */
export function normalizePhoneNumber(input: string): string {
  const phone = input.replace(/[\s()-]/g, '');
  const local = /^(?:0|91)?([6-9]\d{9})$/.exec(phone);
  return local?.[1] ? `+91${local[1]}` : phone;
}
