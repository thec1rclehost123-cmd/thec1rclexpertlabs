import Constants from 'expo-constants';

export type AppEnv = 'staging' | 'production';

export interface GuestEnv {
  readonly appEnv: AppEnv;
  readonly apiBaseUrl: string | null;
}

/** The one place that reads this app's settings. They are filled in by `app.config.ts`. */
export const env: GuestEnv = ((): GuestEnv => {
  const extra = Constants.expoConfig?.extra;
  const apiBaseUrl: unknown = extra?.['apiBaseUrl'];
  return {
    appEnv: extra?.['appEnv'] === 'production' ? 'production' : 'staging',
    apiBaseUrl: typeof apiBaseUrl === 'string' && apiBaseUrl ? apiBaseUrl : null,
  };
})();

/** The list of every designed screen is for testing only. */
export const showDesign = env.appEnv !== 'production';
