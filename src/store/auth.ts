import { create } from 'zustand';

import { ApiError, setSessionExpiredHandler } from '@/api/client';
import { authApi } from '@/api/endpoints';
import { session } from '@/api/session';
import type { User } from '@/api/types';
import { queryClient } from '@/lib/query-client';

type Status = 'loading' | 'signedIn' | 'signedOut';

interface AuthState {
  status: Status;
  user: User | null;
  bootstrap: () => Promise<void>;
  login: (email: string, password: string) => Promise<User>;
  register: (input: { name: string; email: string; phone: string; password: string }) => Promise<User>;
  logout: () => Promise<void>;
  setUser: (user: User) => void;
}

export const useAuth = create<AuthState>((set, get) => ({
  status: 'loading',
  user: null,

  async bootstrap() {
    const stored = await session.load();
    if (!stored) return set({ status: 'signedOut', user: null });
    // Show the cached user immediately; confirm with the server (role/status may have changed).
    set({ status: 'signedIn', user: stored.user });
    try {
      const user = await authApi.me();
      await session.setUser(user);
      set({ user });
    } catch (e) {
      if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
        await session.save(null);
        set({ status: 'signedOut', user: null });
      }
      // Network error: stay signed in with the cached user (works offline / server restarting).
    }
  },

  async login(email, password) {
    const { user, accessToken, refreshToken } = await authApi.login(email.trim(), password);
    await session.save({ tokens: { accessToken, refreshToken }, user });
    queryClient.clear();
    set({ status: 'signedIn', user });
    return user;
  },

  async register(input) {
    await authApi.register(input);
    return get().login(input.email, input.password);
  },

  async logout() {
    const refreshToken = session.get()?.tokens.refreshToken;
    if (refreshToken) await authApi.logout(refreshToken).catch(() => undefined);
    await session.save(null);
    queryClient.clear();
    set({ status: 'signedOut', user: null });
  },

  setUser(user) {
    void session.setUser(user);
    set({ user });
  },
}));

setSessionExpiredHandler(() => {
  queryClient.clear();
  useAuth.setState({ status: 'signedOut', user: null });
});

export const useIsAdmin = () => useAuth((s) => s.user?.role === 'ADMIN');
