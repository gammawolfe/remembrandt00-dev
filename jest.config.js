/**
 * Jest Configuration for Remembrandt
 *
 * Story 1.8: Minimal setup for CI pipeline
 * Story 1.10: Full test infrastructure with React Native Testing Library
 *
 * Note: Uses node environment for fast unit tests. Component tests use
 * @testing-library/react-native directly with manual React Native mocking.
 */

module.exports = {
  testEnvironment: 'node',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  transform: {
    '^.+\\.(js|jsx|ts|tsx)$': 'babel-jest',
  },
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@unimodules/.*|unimodules|sentry-expo|native-base|react-native-svg|nativewind|react-native-css-interop)',
  ],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    // Mock NativeWind CSS interop modules
    '^react-native-css-interop$': '<rootDir>/__mocks__/react-native-css-interop.js',
    '^react-native-css-interop/(.*)$': '<rootDir>/__mocks__/react-native-css-interop.js',
    // Redirect NativeWind JSX runtime to our mock
    '^nativewind/jsx-runtime$': '<rootDir>/__mocks__/react-native-css-interop.js',
    '^nativewind/jsx-dev-runtime$': '<rootDir>/__mocks__/react-native-css-interop.js',
  },
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/types/**',
    '!**/node_modules/**',
  ],
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov', 'html'],
  coverageThreshold: {
    global: {
      branches: 0,
      functions: 0,
      lines: 0,
      statements: 0,
    },
  },
  testMatch: [
    '**/__tests__/**/*.test.{ts,tsx}',
    '**/*.test.{ts,tsx}',
  ],
};
