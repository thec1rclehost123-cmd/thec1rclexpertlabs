import { defineConfig } from 'eslint/config';

import { nextConfig } from '@c1rcle/eslint-config/next';

export default defineConfig(...nextConfig, {
  // The approved design is JavaScript, which the typed rules cannot read.
  ignores: ['.next/**', 'next-env.d.ts', 'src/design/**/*.js', 'src/design/**/*.jsx'],
});
