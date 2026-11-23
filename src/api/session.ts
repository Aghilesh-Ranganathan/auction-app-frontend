import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type { Tokens, User } from '@/api/types';

/**
 * Token + cached-user persistence. SecureStore (Keychain / Keystore) on device; on web, where SecureStore
 * is unavailable, fall back to localStorage (fine for development only).
 */
const KEY = 'auction.session.v1';

export interface StoredSession {
  tokens: Tokens;
  user: User | null;
}

const storage = {
  get: async (k: string) =>
    Platform.OS === 'web' ? globalThis.localStorage?.getItem(k) ?? null : SecureStore.getItemAsync(k),
  set: async (k: string, v: string) =>
    Platform.OS === 'web' ? globalThis.localStorage?.setItem(k, v) : SecureStore.setItemAsync(k, v),
  del: async (k: string) =>
    Platform.OS === 'web' ? globalThis.localStorage?.removeItem(k) : SecureStore.deleteItemAsync(k),
};

let current: StoredSession | null = null;

export const session = {
  get: () => current,

  async load(): Promise<StoredSession | null> {
    try {
      const raw = await storage.get(KEY);
      current = raw ? (JSON.parse(raw) as StoredSession) : null;
    } catch {
      current = null;
    }
    return current;
  },

  async save(next: StoredSession | null) {
    current = next;
    if (next) await storage.set(KEY, JSON.stringify(next));
    else await storage.del(KEY);
  },

  async setTokens(tokens: Tokens) {
    await session.save({ tokens, user: current?.user ?? null });
  },

  async setUser(user: User) {
    if (current) await session.save({ ...current, user });
  },
};

/** Seconds-since-epoch expiry from a JWT, or null if it cannot be read. */
export function jwtExpiry(token: string): number | null {
  try {
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = JSON.parse(globalThis.atob(payload.padEnd(Math.ceil(payload.length / 4) * 4, '=')));
    return typeof json.exp === 'number' ? json.exp : null;
  } catch {
    return null;
  }
}
