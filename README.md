# Auction — mobile app

React Native app (Expo SDK 58, TypeScript) for the auction backend in `../auction-app-backend`.
Runs on Android, iOS and web from one codebase.

## Quick start

```bash
# 1. Backend (in ../auction-app-backend)
npm run db:up && npm run db:setup && npm run dev        # http://localhost:3000

# 2. App
cp .env.example .env        # optional, see "Backend URL"
npm install
npm start                   # scan the QR code with Expo Go, or press a / i / w
```

Sample logins once the backend has sample data: `aarav@sample.dev` / `Sample@123` (bidder), and the admin from the
backend's `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD`.

### Backend URL

`src/lib/config.ts` picks the API URL in this order:

1. `EXPO_PUBLIC_API_URL` in `.env` (for example `http://192.168.1.20:3000/api/v1`)
2. In development: the IP of the machine running Metro, port 3000, so a phone on the same Wi-Fi works with no setup
3. Otherwise `http://10.0.2.2:3000/api/v1` (Android emulator) or `http://localhost:3000/api/v1`

The current URL is shown at the bottom of the **Account** tab.

Backend settings to check for device testing:

- **Images on a real phone:** product images uploaded with the local storage driver use `PUBLIC_BASE_URL`. Set it to
  your machine's LAN address (`http://192.168.x.x:3000`), not `localhost`, or the phone cannot load them.
- **Web only:** add the web dev origin (`http://localhost:8081`) to `CORS_ORIGINS`. Native apps don't need CORS.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm start` | Dev server (Expo Go / dev build / web) |
| `npm run android` / `ios` / `web` | Start and open on a platform |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run lint` | ESLint (`eslint-config-expo`) |
| `npm run doctor` | `expo-doctor` dependency/config check |

All native modules used (`expo-secure-store`, `expo-image-picker`, `expo-crypto`, `expo-image`) ship in Expo Go, so no
custom dev build is needed. Store builds: `npx eas-cli@latest build` (set real `ios.bundleIdentifier` /
`android.package` in `app.json` first; they are placeholders).

## Stack

| Concern | Choice |
| --- | --- |
| Navigation | Expo Router (file-based, `src/app/`), `Stack.Protected` guards for signed-out and admin routes |
| Server state | TanStack Query: caching, pull-to-refresh, infinite lists, polling |
| Client state | Zustand (`src/store/auth.ts`) |
| Token storage | `expo-secure-store` (Keychain/Keystore); `localStorage` on web for development |
| HTTP | `fetch` wrapper in `src/api/client.ts` |

## Layout

```
src/
  app/                      routes (every file is a screen)
    (tabs)/                 Auctions · Categories · My bids · Alerts · Account
    (auth)/                 login, register (modal, only while signed out)
    auction/[id].tsx        details, live countdown, bid form, bid history
    category/[slug].tsx
    admin/                  dashboard, auctions, products (+ images, publish), users, categories
  api/
    client.ts               envelope parsing, ApiError/NetworkError, token refresh
    endpoints.ts            one function per backend endpoint
    types.ts                response types (mirror backend docs/API.md)
    keys.ts, paging.ts      query keys, infinite-list hook
  features/                 bid-panel, product-form
  components/               auction card, countdown, lists, ui/ primitives
  lib/                      money, server-clock time, error messages, config
  store/auth.ts             session state
```

## How the app follows the backend's rules

- **Errors:** every failure becomes `ApiError` with the backend's `errorCode`. The UI switches on the code
  (`src/lib/errors.ts`), never on the message text.
- **Auth:** the 15-minute access token is refreshed before it expires and once more on a 401. Refresh tokens are
  single-use, so concurrent requests share one refresh call; a rejected refresh signs the user out.
- **Money** stays a string end to end. Input is normalised to exactly 2 decimals and compared in integer paise
  (`src/lib/money.ts`).
- **Bidding** (`src/features/bid-panel.tsx`): one `Idempotency-Key` (UUID) per bid attempt. Network failures are
  retried automatically with the same key, and tapping again after a failure reuses it, so a bid can never be placed
  twice. `BID_TOO_LOW` pre-fills the new minimum from `details.minimumNextBid`.
- **Countdowns** use the offset from the server's `serverTime`, not the phone clock (`src/lib/time.ts`).
- **Live updates:** the backend has no push yet, so an open live auction polls every 5 s (only while on screen and the
  app is in the foreground), and the alerts badge every 30 s. Intervals are in `src/lib/config.ts`.
- **Roles:** guests can browse; bidding, My bids and Alerts need sign-in. Admins get the admin console from the Account
  tab and no bidding UI (the backend rejects admin bids).

## Next steps

- Push notifications (Expo Notifications + FCM/APNs) once the backend sends them; then polling can be reduced
- Replace polling with WebSockets/SSE when the backend supports it
- Tests: Jest + React Native Testing Library for `lib/` and the bid flow
