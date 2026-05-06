/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  transform: {
    '^.+\\.(ts|tsx)$': 'ts-jest',
  },

  setupFilesAfterEnv: ['<rootDir>/src/__tests__/setup/afterFramework.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },

  transformIgnorePatterns: [
    'node_modules/(?!(' +
      '(jest-)?react-native' +
      '|@react-native(-community)?' +
      '|expo(nent)?' +
      '|@expo(nent)?/.*' +
      '|react-navigation' +
      '|@react-navigation/.*' +
      '|@stripe/stripe-react-native' +
      '|socket\\.io-client' +
      '|expo-modules-core|expo-router|react-native' +
      '|zustand' +
      ')/)',
  ],

  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },

  setupFiles: ['<rootDir>/src/__tests__/setup/nativeModules.ts'],

  setupFilesAfterEnv: ['<rootDir>/src/__tests__/setup/afterFramework.ts'],

  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],

  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    'app/**/*.{ts,tsx}',
    '!src/__tests__/**',
    '!**/*.d.ts',
  ],

  coverageThreshold: {
    global: { branches: 70, functions: 70, lines: 70, statements: 70 },
  },

  testMatch: ['**/__tests__/**/*.test.{ts,tsx}'],
};
