import { defineConfig } from 'eslint/config';

import { reactNativeConfig } from '@c1rcle/eslint-config/react-native';

export default defineConfig(
  ...reactNativeConfig,
  { ignores: ['.expo/**', 'dist/**', 'jest.config.js'] },
  {
    /*
     * SAMPLE DATA ONLY. These screens show records from `src/data` that have no fixed shape until the
     * API gives them one. Remove a file from this list when it is connected.
     */
    files: ['src/screens/**', 'src/data/**', 'src/ui/ShareSheet.tsx'],
    rules: {
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
      '@typescript-eslint/no-base-to-string': 'off',
      '@typescript-eslint/no-confusing-void-expression': 'off',
      '@typescript-eslint/no-unnecessary-condition': 'off',
      '@typescript-eslint/prefer-nullish-coalescing': 'off',
      '@typescript-eslint/restrict-plus-operands': 'off',
      '@typescript-eslint/restrict-template-expressions': 'off',
      'no-implicit-coercion': 'off',
    },
  },
  {
    /* A rectangle's own `x` and `y` are read as an old transform that shares their names. */
    files: ['src/**/*.tsx'],
    rules: { '@typescript-eslint/no-deprecated': 'off' },
  },
  {
    /* Shapes and movements are written as short strings with numbers in them. */
    files: ['src/ui/**', 'src/theme/**'],
    rules: { '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }] },
  },
);
