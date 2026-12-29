const path = require('node:path');

const preset = require('jest-expo/jest-preset');

// The scanner uses an older React Native, and the preset can pick that one up. Always use this app's.
const rn = path.dirname(require.resolve('react-native/package.json'));

module.exports = {
  ...preset,
  moduleNameMapper: {
    ...preset.moduleNameMapper,
    '^react-native/react-private-interface$': `${rn}/src/react-private-interface.js`,
    '^react-native/setup-env$': `${rn}/src/setup-env.js`,
    '^react-native($|/.*)': `${rn}/$1`,
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@assets/(.*)$': '<rootDir>/assets/$1',
  },
  transformIgnorePatterns: [
    'node_modules/(?!(\\.pnpm|((jest-)?react-native|@react-native|expo|@expo|react-navigation|@react-navigation|standard-navigation)))',
  ],
};
