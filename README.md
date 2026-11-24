# Auction — frontend

Cross-platform client for an online auction marketplace, built with **Expo SDK 58**, **React Native 0.88** and
**TypeScript**. One codebase runs on **Android, iOS and the web**.

Shoppers browse live auctions, place bids and get outbid alerts. Administrators manage products, auctions, users and
categories from a built-in admin console.

> This repository contains the frontend only. It talks to a separate REST backend (Node/Express + PostgreSQL):
> **[auction-app-backend](https://github.com/Aghilesh-Ranganathan/auction-app-backend)**. You need that backend
> running to use the app.

## Features

**For shoppers**

- Browse live, upcoming and sold auctions with search, sorting and condition filters
- Category pages
- Auction detail with photo carousel, live countdown, bid history and a bid form
- **My bids**: auctions you're active in, won or lost, plus your full bid history
- **Alerts**: outbid, won and cancelled notifications, with an unread badge
- Account menu in the top-right corner (avatar), with profile editing and sign-out

**For administrators**

- Dashboard with live stats, recent bids and recent winners
- Products: create drafts, upload images, edit, publish (starts a 24-hour auction), archive or delete
- Auctions: inspect terms, bids and results; cancel a running auction with a reason
- Users: search, view bids and wins, block or unblock
- Categories: add and hide or show categories
- Sidebar layout on wide screens (≥ 1024 px); a stacked layout on phones

## Requirements

- **Node.js 20+** and npm
- The **auction backend** running and reachable (see [Connecting to the backend](#connecting-to-the-backend))
- For phones: the **Expo Go** app ([Android](https://play.google.com/store/apps/details?id=host.exp.exponent) /
  [iOS](https://apps.apple.com/app/expo-go/id982107779)), or an Android emulator / iOS simulator

## Getting started

```bash
git clone https://github.com/Aghilesh-Ranganathan/auction-app-frontend.git
cd auction-app-frontend
npm install
cp .env.example .env      # then set EXPO_PUBLIC_API_URL (see below)
npm start
```

`npm start` opens the Expo dev server. From there:

- press **w** to open the web app (http://localhost:8081)
- press **a** / **i** for an Android emulator / iOS simulator
- or scan the QR code with Expo Go on a phone on the same Wi-Fi

After changing `.env`, restart with a cleared cache: `npx expo start -c`. `EXPO_PUBLIC_*` variables are read when the
bundle is built, not at runtime.

## Connecting to the backend

The API URL must include `/api/v1`. `src/lib/config.ts` chooses it in this order:

1. `EXPO_PUBLIC_API_URL` from `.env`, for example `http://localhost:3000/api/v1`
2. In development, if that is unset: the IP of the machine running Metro, port 3000. A phone on the same Wi-Fi then
   works with no setup.
3. Otherwise `http://10.0.2.2:3000/api/v1` (Android emulator) or `http://localhost:3000/api/v1`

The URL in use is shown at the bottom of the **Account settings** page (avatar menu → Account settings).

| Running the app on | Use as `EXPO_PUBLIC_API_URL` |
| --- | --- |
| Web browser or iOS simulator | `http://localhost:<port>/api/v1` |
| Android emulator | `http://10.0.2.2:<port>/api/v1` |
| Real phone (Expo Go) | `http://<your-computer's-LAN-IP>:<port>/api/v1` |

The backend also needs these settings:

- **`CORS_ORIGINS`** must include the web origin, `http://localhost:8081`, or the browser blocks every request. Native
  apps don't need CORS.
- **`PUBLIC_BASE_URL`** must be an address the device can reach (your LAN IP rather than `localhost` when testing on
  a phone), or uploaded product images won't load.

### Sample accounts

If the backend was seeded with its sample data, you can sign in as a bidder with `aarav@sample.dev` / `Sample@123`.
The admin account comes from the backend's `SEED_ADMIN_EMAIL` and `SEED_ADMIN_PASSWORD` settings.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm start` | Start the Expo dev server |
| `npm run web` / `android` / `ios` | Start and open on one platform |
| `npm run typecheck` | Type-check with `tsc --noEmit` |
| `npm run lint` | ESLint (`eslint-config-expo`) |
| `npm run doctor` | Check dependencies and config with `expo-doctor` |

All native modules used (`expo-secure-store`, `expo-image-picker`, `expo-crypto`, `expo-image`) are included in Expo
Go, so no custom dev build is needed. For store builds use `npx eas-cli@latest build`. Set real
`ios.bundleIdentifier` and `android.package` values in `app.json` first; the current ones are placeholders.

## Tech stack

| Concern | Choice |
| --- | --- |
| Navigation | Expo Router (file-based routes in `src/app/`), with `Stack.Protected` guards for signed-out and admin routes |
| Server state | TanStack Query: caching, pull-to-refresh, infinite lists, polling |
| Client state | Zustand: session (`src/store/auth.ts`) and in-app dialogs (`src/lib/confirm.ts`) |
| Token storage | `expo-secure-store` (Keychain / Keystore); `localStorage` on web, for development only |
| HTTP | Small `fetch` wrapper in `src/api/client.ts` |
| Styling | React Native `StyleSheet` with shared theme tokens (`src/constants/theme.ts`), light and dark mode |

## Project structure

```
src/
  app/                       routes: every file is a screen
    (tabs)/                  Home · Categories · My bids · Alerts
    (auth)/                  login, register (modal, only while signed out)
    account.tsx              profile and sign-out (opened from the avatar menu)
    auction/[id].tsx         auction detail, countdown, bid form, bid history
    category/[slug].tsx      auctions in one category
    admin/                   admin console: dashboard, auctions, products, users, categories
  api/
    client.ts                response envelope, ApiError / NetworkError, token refresh
    endpoints.ts             one function per backend endpoint
    types.ts                 response types
    keys.ts, paging.ts       query keys, infinite-list hook
  components/
    ui/                      buttons, cards, chips, badges, fields, avatar, empty and error states
    admin/ui.tsx             admin building blocks: sections, list rows, stat cards, toolbar
    account-menu.tsx         avatar drop-down in the header
    dialog-host.tsx          in-app confirm and notice dialog
  features/                  bid panel, product form
  hooks/                     theme, debounce, refetch-on-focus
  lib/                       config, money, server-clock time, error messages, dialogs
  store/auth.ts              session state
```

## How the app follows the backend's rules

- **Errors:** every failed request becomes an `ApiError` carrying the backend's `errorCode`. The UI chooses messages
  by code (`src/lib/errors.ts`), never by matching the message text.
- **Auth:** the 15-minute access token is refreshed before it expires, and once more after a 401. Refresh tokens are
  single-use, so concurrent requests share one refresh call. If the refresh is rejected, the user is signed out.
- **Money** stays a string end to end. Input is normalised to exactly 2 decimals and compared in integer paise
  (`src/lib/money.ts`).
- **Bidding** (`src/features/bid-panel.tsx`): each bid attempt gets one `Idempotency-Key` (UUID). Network failures are
  retried with the same key, and tapping again after a failure reuses it, so a bid can never be placed twice. On
  `BID_TOO_LOW` the form fills in the new minimum from `details.minimumNextBid`.
- **Countdowns** use the offset from the server's `serverTime`, not the device clock (`src/lib/time.ts`).
- **Live updates:** the backend has no push yet, so the app polls, and only while the relevant screen is visible:
  an open live auction every 5 s, My bids → Active every 15 s, the Alerts list every 30 s. The Alerts badge polls
  every 30 s on every screen. Intervals are in `src/lib/config.ts`.
- **Roles:** guests can browse. Bidding, My bids and Alerts need sign-in. Admins reach the console from the avatar
  menu and get no bidding UI, because the backend rejects bids from admins.

## Troubleshooting

| Symptom | Likely cause |
| --- | --- |
| "Cannot reach the server" | Backend not running, wrong `EXPO_PUBLIC_API_URL`, or another program is using the backend's port |
| Works on a phone but not in the browser | The web origin is missing from the backend's `CORS_ORIGINS` |
| Product images don't load on a phone | The backend's `PUBLIC_BASE_URL` points to `localhost` |
| `.env` change has no effect | Restart with `npx expo start -c` |

## Roadmap

- Push notifications (Expo Notifications + FCM / APNs) once the backend sends them, so polling can be reduced
- Replace polling with WebSockets or server-sent events when the backend supports them
- Tests: Jest and React Native Testing Library for `lib/` and the bid flow
