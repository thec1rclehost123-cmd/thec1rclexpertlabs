import type { ExpoConfig } from 'expo/config';

/**
 * Every screen still runs on the sample data in `src/data`. Set this to false when the last of it
 * is gone. Until then a production build stops here, so guests can never be shown made-up tickets.
 */
const SAMPLE_DATA = true as boolean;

const appEnv = process.env['EXPO_PUBLIC_ENV'] === 'production' ? 'production' : 'staging';
const apiBaseUrl = process.env['EXPO_PUBLIC_API_BASE_URL'];

if (appEnv === 'production' && SAMPLE_DATA) {
  throw new Error(
    'The guest app still uses sample data (src/data). It cannot be built for production.',
  );
}
if (appEnv === 'production' && !apiBaseUrl) {
  throw new Error('EXPO_PUBLIC_API_BASE_URL is required for production guest app builds');
}

const config: ExpoConfig = {
  name: 'THE C1RCLE',
  slug: 'c1rcle-guest',
  scheme: 'c1rcle',
  version: '0.1.0',
  orientation: 'portrait',
  userInterfaceStyle: 'dark',
  backgroundColor: '#000000',
  icon: './assets/icon.png',
  ios: { supportsTablet: false },
  android: { softwareKeyboardLayoutMode: 'pan' },
  web: { bundler: 'metro', output: 'single' },
  plugins: [
    'expo-router',
    'expo-font',
    'expo-image',
    [
      'expo-splash-screen',
      { backgroundColor: '#000000', image: './assets/icon.png', imageWidth: 120 },
    ],
  ],
  extra: { appEnv, apiBaseUrl: apiBaseUrl ?? null },
};

export default config;
