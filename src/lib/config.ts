import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Backend base URL (including `/api/v1`).
 * 1. `EXPO_PUBLIC_API_URL` from `.env` wins.
 * 2. In development, fall back to the machine running Metro on port 3000, so a phone on the same Wi-Fi
 *    (Expo Go) reaches the backend without extra setup.
 * 3. Last resort: the Android emulator's alias for the host, or localhost.
 */
function resolveApiUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL;
  if (fromEnv) return fromEnv.replace(/\/+$/, '');
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  if (host) return `http://${host}:3000/api/v1`;
  return Platform.OS === 'android' ? 'http://10.0.2.2:3000/api/v1' : 'http://localhost:3000/api/v1';
}

export const API_URL = resolveApiUrl();
export const REQUEST_TIMEOUT_MS = 20_000;
/** How often an open, live auction screen re-fetches (the backend has no push yet). */
export const AUCTION_POLL_MS = 5_000;
export const NOTIFICATION_POLL_MS = 30_000;
