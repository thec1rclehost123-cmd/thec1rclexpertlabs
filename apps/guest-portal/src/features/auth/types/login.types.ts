// Login page presentation types.

export type AuthStep =
  'methods' | 'email_code_login' | 'phone_code_login' | 'signup' | 'verify_phone';

/** Which channel a new guest proves with a code at registration. */
export type SignupMethod = 'email' | 'phone';

export interface CountryOption {
  code: string;
  name: string;
  dialCode: string;
  flag: string;
}

export interface LoginFormState {
  name: string;
  email: string;
  code: string;
  /** ISO country code from `supportedCountries` (phone step). */
  country: string;
  /** National number as typed, without the dial code. */
  phone: string;
}

export interface LoginFixtureData {
  hero: {
    headline: string[];
    tagline: string;
  };
  availableCities: string[];
  tasteOptions: string[];
  intentOptions: string[];
  supportedCountries: CountryOption[];
  defaultOtp: string;
}

export interface LoginStatusState {
  type: 'idle' | 'info' | 'error';
  message?: string;
  /** Registration 409: offer a link to the code sign-in. */
  signInInstead?: boolean;
  /** Registration 503 on the phone path: offer to verify by email instead. */
  useEmailInstead?: boolean;
}

/** Inline, per-field registration errors. */
export type LoginFieldErrors = Partial<Record<'name' | 'email' | 'phone' | 'code', string>>;
