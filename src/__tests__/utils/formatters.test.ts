/**
 * formatters.test.ts
 * Pure unit tests for utility formatters — no mocks, no async, no UI.
 */
import {
  formatCurrency,
  formatDate,
  formatRelativeTime,
  formatDuration,
  formatDistance,
} from '../../utils/formatters';

describe('formatCurrency', () => {
  it('formats a whole dollar amount', () => {
    expect(formatCurrency(25)).toBe('$25.00');
  });

  it('formats a decimal amount', () => {
    expect(formatCurrency(12.5)).toBe('$12.50');
  });

  it('formats zero', () => {
    expect(formatCurrency(0)).toBe('$0.00');
  });

  it('formats a large amount', () => {
    expect(formatCurrency(1050)).toBe('$1,050.00');
  });

  it('supports other currencies', () => {
    const result = formatCurrency(100, 'GBP');
    expect(result).toContain('100');
    expect(result).toContain('£');
  });
});

describe('formatDate', () => {
  it('formats an ISO date string', () => {
    const result = formatDate('2024-06-15T10:00:00.000Z');
    // Month + Day + Year should appear (locale-independent check)
    expect(result).toMatch(/Jun/i);
    expect(result).toContain('15');
    expect(result).toContain('2024');
  });

  it('handles start-of-year dates', () => {
    const result = formatDate('2024-01-01T00:00:00.000Z');
    expect(result).toMatch(/Jan/i);
    expect(result).toContain('2024');
  });
});

describe('formatRelativeTime', () => {
  const now = Date.now();

  it('returns "just now" for very recent timestamps', () => {
    const iso = new Date(now - 30000).toISOString(); // 30 seconds ago
    expect(formatRelativeTime(iso)).toBe('just now');
  });

  it('returns minutes ago for timestamps < 1 hour old', () => {
    const iso = new Date(now - 5 * 60000).toISOString(); // 5 minutes ago
    expect(formatRelativeTime(iso)).toBe('5m ago');
  });

  it('returns hours ago for timestamps < 24 hours old', () => {
    const iso = new Date(now - 3 * 3600000).toISOString(); // 3 hours ago
    expect(formatRelativeTime(iso)).toBe('3h ago');
  });

  it('returns a formatted date for timestamps > 24 hours old', () => {
    const iso = new Date(now - 2 * 86400000).toISOString(); // 2 days ago
    const result = formatRelativeTime(iso);
    // Should NOT be "Xm ago" or "Xh ago"
    expect(result).not.toMatch(/ago/);
    expect(result.length).toBeGreaterThan(4);
  });

  it('returns "just now" for exactly 0ms ago', () => {
    expect(formatRelativeTime(new Date(now).toISOString())).toBe('just now');
  });
});

describe('formatDuration', () => {
  it('formats zero seconds', () => {
    expect(formatDuration(0)).toBe('00:00');
  });

  it('formats 90 seconds as 01:30', () => {
    expect(formatDuration(90)).toBe('01:30');
  });

  it('formats exactly 1 minute', () => {
    expect(formatDuration(60)).toBe('01:00');
  });

  it('pads single digit seconds', () => {
    expect(formatDuration(65)).toBe('01:05');
  });

  it('handles large values (over an hour)', () => {
    expect(formatDuration(3661)).toBe('61:01');
  });
});

describe('formatDistance', () => {
  it('shows metres for distances under 1km', () => {
    expect(formatDistance(0.5)).toBe('500m');
  });

  it('shows kilometres for distances over 1km', () => {
    expect(formatDistance(2.5)).toBe('2.50km');
  });

  it('shows metres for exactly 0.999km', () => {
    expect(formatDistance(0.999)).toBe('999m');
  });

  it('shows km for exactly 1km', () => {
    expect(formatDistance(1)).toBe('1.00km');
  });

  it('rounds metres to the nearest whole number', () => {
    expect(formatDistance(0.1234)).toBe('123m');
  });
});
