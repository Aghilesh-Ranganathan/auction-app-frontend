import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';

import { AppProviders } from '@/components/providers';
import { useAuth } from '@/store/auth';

void SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  return (
    <AppProviders>
      <RootNavigator />
    </AppProviders>
  );
}

function RootNavigator() {
  const status = useAuth((s) => s.status);
  const isAdmin = useAuth((s) => s.user?.role === 'ADMIN');

  useEffect(() => {
    void useAuth.getState().bootstrap();
  }, []);

  useEffect(() => {
    if (status !== 'loading') void SplashScreen.hideAsync();
  }, [status]);

  if (status === 'loading') return null;

  return (
    <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
      {/*
        Order matters: when a guarded screen becomes unavailable (or "/" is opened), Expo Router falls back to the
        first available screen. Shoppers and guests land on the marketplace tabs; admins land on the dashboard.
      */}
      <Stack.Protected guard={!isAdmin}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="auction/[id]" options={{ title: '' }} />
        <Stack.Screen name="category/[slug]" options={{ title: '' }} />
      </Stack.Protected>

      {/* Admins only work in the console: no marketplace or bidding screens. */}
      <Stack.Protected guard={isAdmin}>
        <Stack.Screen name="admin" options={{ headerShown: false }} />
      </Stack.Protected>

      <Stack.Screen name="account" options={{ title: 'Account' }} />

      {/* Sign-in screens exist only while signed out (they close themselves on login). */}
      <Stack.Protected guard={status === 'signedOut'}>
        <Stack.Screen name="(auth)" options={{ headerShown: false, presentation: 'modal' }} />
      </Stack.Protected>
    </Stack>
  );
}
