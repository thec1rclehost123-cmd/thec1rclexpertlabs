// Login page presentation types.

export type AuthStep = 'methods' | 'email_login' | 'signup' | 'verify_email';

export interface CountryOption {
  code: string;
  name: string;
  dialCode: string;
  flag: string;
}

export interface LoginFormState {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  code: string;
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
}
