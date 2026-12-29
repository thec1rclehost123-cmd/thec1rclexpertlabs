/** Promo and promoter codes. The server decides if a code works. These are samples. */
export interface Code {
  /** The promoter it belongs to. */
  readonly who?: string;
  readonly off: (tickets: number) => number;
}

export const CODES: Readonly<Record<string, Code>> = {
  KABIR: { who: 'Kabir', off: () => 0 },
  REDLAMP10: { off: (tickets) => Math.round(tickets * 0.1) },
};

/** Codes that have ended. */
const ENDED = ['NEHA20'];

export interface CodeProblem {
  readonly title: string;
  readonly text: string;
}

/** Why a code can't be used, for the toast. Null when it is fine. */
export const problemWith = (code: string, forTable = false): CodeProblem | null => {
  const typed = code.trim().toUpperCase();
  if (ENDED.includes(typed))
    return { title: 'This code has expired', text: 'You can still book at the usual price.' };
  const known = CODES[typed];
  if (!known && typed !== 'FIRSTNIGHT')
    return { title: 'That code isn’t right', text: 'Check the spelling.' };
  if (forTable && !known?.who)
    return { title: 'That code won’t work here', text: 'It’s for tickets only.' };
  return null;
};
