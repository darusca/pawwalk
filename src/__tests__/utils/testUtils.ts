/**
 * testUtils.ts
 * Shared helpers, factory functions and a custom render wrapper
 * that wraps components in all providers they need.
 */
import React from 'react';
import { render, RenderOptions } from '@testing-library/react-native';
import { User, UserRole } from '../../types/user.types';
import { WalkBooking, WalkStatus, WalkSession } from '../../types/walk.types';
import { Payment, PaymentStatus, EarningsSummary } from '../../types/payment.types';

// ─── Factory functions ────────────────────────────────────────────────────────

export function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: 'user-owner-1',
    email: 'owner@pawwalk.com',
    name: 'Jane Owner',
    role: UserRole.OWNER,
    avatarUrl: undefined,
    phone: '+27 11 000 0000',
    createdAt: '2024-01-01T00:00:00.000Z',
    ...overrides,
  };
}

export function makeWalker(overrides: Partial<User> = {}): User {
  return makeUser({
    id: 'user-walker-1',
    email: 'walker@pawwalk.com',
    name: 'Bob Walker',
    role: UserRole.WALKER,
    isAvailable: true,
    hourlyRate: 25,
    rating: 4.8,
    totalWalks: 42,
    bio: 'Professional dog walker with 5 years experience.',
    ...overrides,
  } as any);
}

export function makeBooking(overrides: Partial<WalkBooking> = {}): WalkBooking {
  return {
    id: 'booking-1',
    ownerId: 'user-owner-1',
    walkerId: 'user-walker-1',
    dogIds: ['dog-1'],
    scheduledAt: new Date(Date.now() + 86400000).toISOString(), // tomorrow
    durationMinutes: 60,
    status: WalkStatus.PENDING,
    totalAmount: 25,
    walker: makeWalker() as any,
    dogs: [
      {
        id: 'dog-1',
        name: 'Rex',
        breed: 'Labrador',
        age: 3,
        weight: 30,
        ownerId: 'user-owner-1',
        createdAt: '2024-01-01T00:00:00.000Z',
      },
    ],
    ...overrides,
  };
}

export function makeSession(overrides: Partial<WalkSession> = {}): WalkSession {
  return {
    bookingId: 'booking-1',
    startedAt: new Date().toISOString(),
    route: [
      { latitude: -26.2041, longitude: 28.0473 },
      { latitude: -26.2045, longitude: 28.0478 },
    ],
    currentLocation: { latitude: -26.2045, longitude: 28.0478 },
    distanceKm: 0.06,
    elapsedSeconds: 120,
    updates: [],
    ...overrides,
  };
}

export function makePayment(overrides: Partial<Payment> = {}): Payment {
  return {
    id: 'payment-1',
    bookingId: 'booking-1',
    amount: 25,
    currency: 'usd',
    status: PaymentStatus.CAPTURED,
    createdAt: '2024-06-01T10:00:00.000Z',
    ...overrides,
  };
}

export function makeEarnings(overrides: Partial<EarningsSummary> = {}): EarningsSummary {
  return {
    totalEarned: 1050,
    thisWeek: 175,
    thisMonth: 525,
    pendingPayout: 0,
    completedWalks: 42,
    breakdown: [
      { date: '2024-06-01', amount: 25, walkId: 'booking-1' },
      { date: '2024-06-02', amount: 25, walkId: 'booking-2' },
    ],
    ...overrides,
  };
}

// ─── Auth mock responses ──────────────────────────────────────────────────────

export function makeAuthResponse(role: UserRole = UserRole.OWNER) {
  const user = role === UserRole.OWNER ? makeUser() : makeWalker();
  return {
    user,
    accessToken: 'mock-access-token-abc123',
    refreshToken: 'mock-refresh-token-xyz789',
  };
}

// ─── Custom render (wraps in providers if needed) ─────────────────────────────

/**
 * Use this instead of RNTL's render() so all components
 * have access to required context (navigation, etc.)
 */
export function renderWithProviders(
  ui: React.ReactElement,
  options?: Omit<RenderOptions, 'wrapper'>
) {
  // Add any global providers here (e.g. ThemeProvider, NavigationContainer mock)
  return render(ui, options);
}

// ─── Async helpers ────────────────────────────────────────────────────────────

/** Flush all pending promises and microtasks */
export async function flushPromises(): Promise<void> {
  await new Promise((resolve) => setImmediate(resolve));
}

/** Wait for a condition to be true (polls every 10ms) */
export async function waitForCondition(fn: () => boolean, timeoutMs = 1000): Promise<void> {
  const start = Date.now();
  while (!fn()) {
    if (Date.now() - start > timeoutMs) throw new Error('waitForCondition timeout');
    await new Promise((r) => setTimeout(r, 10));
  }
}
