# 🐾 PawWalk — React Native App

## Entry Point & Boot Sequence

```
index.ts                          ← npm/Expo package entry (imports expo-router/entry)
    ↓
app/_layout.tsx                   ← Root layout (StripeProvider, GestureHandler, AuthGate)
    ↓
AuthGate (inside _layout.tsx)     ← Reads auth store → decides which group to render
    ↓
   ┌─────────────────────────────────────────────────────┐
   │                                                     │
app/(auth)/_layout.tsx         app/(owner)/_layout.tsx   app/(walker)/_layout.tsx
   ├── login.tsx  ← default    ├── index.tsx (dashboard) ├── index.tsx (dashboard)
   └── register.tsx            ├── book.tsx              ├── walks.tsx
                               ├── tracking.tsx          ├── earnings.tsx
                               ├── schedule.tsx          └── availability.tsx
                               └── payments.tsx
```

### How routing works (Expo Router = file-based)

- **No `App.tsx`** — Expo Router replaces it. The `index.ts` at the root simply does
  `import 'expo-router/entry'` which bootstraps the file-based router.
- **`app/index.tsx`** — the `/` route, immediately redirects to `/(auth)/login`.
- **`AuthGate`** in `app/_layout.tsx` watches the Zustand auth store. When a user
  logs in/out, it redirects to the correct group without any manual navigation call.

### Session rehydration

On app launch, `AuthGate` calls `authService.getMe()` using the token stored in
`expo-secure-store`. If valid, it restores the user and forwards them to their dashboard.
If invalid (token expired / first launch), they land on the login screen.

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Start the Expo dev server
npx expo start

# 3. Scan the QR code with Expo Go on your device
#    — or press 'a' for Android emulator, 'i' for iOS simulator
```

### Environment variables

Copy `app.json` `extra` block to match your backend:

```json
"extra": {
  "API_URL": "http://YOUR_LOCAL_IP:3000",
  "WS_URL": "ws://YOUR_LOCAL_IP:3001",
  "STRIPE_PUBLISHABLE_KEY": "pk_test_...",
  "eas": { "projectId": "YOUR_EAS_PROJECT_ID" }
}
```

Use your machine's LAN IP (not `localhost`) so the physical device can reach the backend.

---

## File Structure (complete)

```
pawwalk/
├── index.ts                      ← Entry point (expo-router/entry)
├── app/
│   ├── _layout.tsx               ← Root: Stripe, Gesture, AuthGate, Socket
│   ├── index.tsx                 ← Redirect to /(auth)/login
│   ├── notifications.tsx         ← Notification centre (all roles)
│   ├── (auth)/
│   │   ├── _layout.tsx
│   │   ├── login.tsx
│   │   └── register.tsx
│   ├── (owner)/
│   │   ├── _layout.tsx           ← Tab bar (Home/Book/Schedule/Payments)
│   │   ├── index.tsx             ← Dashboard
│   │   ├── book.tsx              ← Find & book a walker
│   │   ├── tracking.tsx          ← Live GPS map
│   │   ├── schedule.tsx          ← Calendar view
│   │   └── payments.tsx          ← Stripe PaymentSheet + history
│   └── (walker)/
│       ├── _layout.tsx           ← Tab bar (Home/Walks/Schedule/Earnings)
│       ├── index.tsx             ← Dashboard + pending requests
│       ├── walks.tsx             ← Active walk controls + GPS emit
│       ├── earnings.tsx          ← Earnings dashboard + Stripe Connect
│       └── availability.tsx      ← Toggle available/unavailable
├── src/
│   ├── hooks/
│   │   ├── useAuth.ts            ← login / register / logout
│   │   ├── useGPSTracking.ts     ← Walker emits GPS, Owner receives
│   │   ├── useNotifications.ts   ← Push registration + deep-link routing
│   │   ├── usePayments.ts        ← Payment history, earnings, Stripe Connect
│   │   ├── useStripePayment.ts   ← Full PaymentSheet flow
│   │   └── useWalkSession.ts     ← Start / end / postUpdate
│   ├── services/
│   │   ├── api/
│   │   │   ├── client.ts         ← Axios singleton (JWT interceptors)
│   │   │   ├── authService.ts
│   │   │   ├── walkService.ts
│   │   │   └── paymentService.ts
│   │   ├── socket/socketService.ts
│   │   ├── location/locationService.ts
│   │   └── notifications/notificationService.ts
│   ├── store/
│   │   ├── authStore.ts
│   │   ├── walkStore.ts
│   │   └── notificationStore.ts
│   ├── components/
│   │   ├── notifications/NotificationBell.tsx
│   │   ├── owner/WalkProgressCard.tsx
│   │   └── walker/WalkControls.tsx
│   ├── types/
│   │   ├── auth.types.ts
│   │   ├── walk.types.ts
│   │   ├── payment.types.ts
│   │   ├── notification.types.ts
│   │   └── api.types.ts
│   └── utils/formatters.ts
├── app.json
├── eas.json
└── tsconfig.json
```

---

## Auth Flow

```
App cold start
    │
    ▼
AuthGate: getMe() → success?
    │                    │
    NO                  YES
    │                    │
    ▼                    ▼
/(auth)/login      user.role === 'owner'?
                    │              │
                   YES             NO
                    │              │
                    ▼              ▼
              /(owner)       /(walker)
```

## Role-based access

| Route group   | Allowed roles |
|---------------|---------------|
| `(auth)`      | Unauthenticated only |
| `(owner)`     | `owner` only |
| `(walker)`    | `walker` only |

Cross-role navigation is prevented by `AuthGate` which watches `useSegments()` + the auth store.
