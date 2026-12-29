/** Why this date of birth cannot be used, or null. Dates are compared in India time. */
export function birthdayProblem(dateOfBirth: string, now = new Date()): string | null {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(now);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) || dateOfBirth < '1900' || dateOfBirth >= today)
    return 'Enter your date of birth.';
  const adultIfBornBy = `${String(Number(today.slice(0, 4)) - 18)}${today.slice(4)}`;
  return dateOfBirth > adultIfBornBy ? 'You need to be 18 or older to join.' : null;
}
