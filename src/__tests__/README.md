# 🧪 PawWalk — Test Suite

## Setup

```bash
# Install all dev dependencies (adds jest, jest-expo, RNTL, etc.)
npm install

# Run all tests once
npm test

# Watch mode (re-runs on file change)
npm run test:watch

# Coverage report
npm run test:coverage

# CI mode (no watch, exits after run)
npm run test:ci
```

---

## What's tested

### Stores (Zustand — pure state logic)
| File | What it covers |
|------|---------------|
| `store/authStore.test.ts` | setUser, clearUser, setLoading, login→logout cycle |
| `store/notificationStore.test.ts` | addNotification, markRead, markAllRead, badge count, 50-item cap |
| `store/walkStore.test.ts` | setSession, setCurrentLocation, addRoutePoint, resetWalk, GPS simulation |

### Services (mocked API — no real HTTP)
| File | What it covers |
|------|---------------|
| `services/authService.test.ts` | login, register, logout, getMe — correct API calls, SecureStore writes, error propagation |

### Hooks (real store + mocked service)
| File | What it covers |
|------|---------------|
| `hooks/useAuth.test.ts` | isLoading during request, user set on success, user cleared on logout, error propagation, full cycle |

### Screens (RNTL component tests)
| File | What it covers |
|------|---------------|
| `screens/AuthScreens.test.tsx` | Login: renders, validation, submission, loading state, error Alert |
| | Register: renders, role toggle, validation, submission |

### Utilities (pure functions — no mocks)
| File | What it covers |
|------|---------------|
| `utils/formatters.test.ts` | formatCurrency, formatDate, formatRelativeTime, formatDuration, formatDistance |

---

## Architecture of the test setup

```
src/__tests__/
├── setup/
│   ├── nativeModules.ts    ← jest.mock() for all native/Expo modules
│   │                          Runs via setupFiles (before Jest installs)
│   └── afterFramework.ts   ← Extends expect() with @testing-library/jest-native
│                              Runs via setupFilesAfterFramework
├── utils/
│   └── testUtils.ts        ← Factory functions (makeUser, makeBooking, etc.)
│                              renderWithProviders() custom render wrapper
├── store/
│   ├── authStore.test.ts
│   ├── notificationStore.test.ts
│   └── walkStore.test.ts
├── services/
│   └── authService.test.ts
├── hooks/
│   └── useAuth.test.ts
├── screens/
│   └── AuthScreens.test.tsx
└── utils/
    └── formatters.test.ts
```

---

## How mocking works

### Native modules (`nativeModules.ts`)
Every Expo/native module that can't run in Node is mocked here:
- `expo-secure-store` → in-memory key-value store
- `expo-location` → returns Johannesburg coordinates
- `expo-notifications` → no-op stubs
- `@stripe/stripe-react-native` → `initPaymentSheet` and `presentPaymentSheet` return success
- `socket.io-client` → jest.fn() stubs for emit, on, off
- `expo-router` → `useRouter` returns `{ push, replace, back }` jest.fn()s

### Service mocking (per test file)
```typescript
jest.mock('../../services/api/authService');
const mockAuthService = authService as jest.Mocked<typeof authService>;
mockAuthService.login.mockResolvedValueOnce(makeAuthResponse());
```

### API client mocking
```typescript
jest.mock('../../services/api/client', () => ({
  apiClient: { post: jest.fn(), get: jest.fn() },
}));
```

---

## Adding more tests

### New store action
```typescript
it('does the new thing', () => {
  act(() => { useMyStore.getState().newAction(args); });
  expect(useMyStore.getState().field).toBe(expectedValue);
});
```

### New service call
```typescript
mockPost.mockResolvedValueOnce({ data: { data: yourResponseShape, success: true } });
const result = await myService.newMethod(args);
expect(mockPost).toHaveBeenCalledWith('/expected/endpoint', expectedBody);
```

### New screen
```typescript
it('renders the important thing', () => {
  renderWithProviders(<MyScreen />);
  expect(screen.getByText('Expected Text')).toBeTruthy();
});
```

---

## Coverage targets (configured in `jest.config.js`)

| Metric | Threshold |
|--------|-----------|
| Branches | 70% |
| Functions | 70% |
| Lines | 70% |
| Statements | 70% |

Run `npm run test:coverage` to see a full HTML report in `coverage/lcov-report/index.html`.
