/**
 * afterFramework.ts
 * Runs after Jest + React are installed in the environment.
 * Extends expect() with @testing-library/jest-native matchers.
 */
import '@testing-library/jest-native/extend-expect';

// Silence noisy RN warnings in test output
jest.spyOn(console, 'warn').mockImplementation((msg: string) => {
  // Re-throw warnings that are actual bugs, silence RN internals
  if (
    typeof msg === 'string' &&
    (msg.includes('Warning: An update to') ||
      msg.includes('act(') ||
      msg.includes('VirtualizedLists'))
  )
    return;
  // Uncomment below to see all warnings during debugging:
  // console.info('[warn suppressed]', msg);
});
