import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useRef } from 'react';
import { Pressable } from 'react-native';

import { AppProviders } from '@/components/providers';
import { useTheme } from '@/hooks/use-theme';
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

  // Send people to their home screen when they sign in or out (not on app start, so deep links still work):
  // admins to the dashboard, everyone else to the marketplace.
  const prevStatus = useRef(status);
  useEffect(() => {
    const prev = prevStatus.current;
    prevStatus.current = status;
    let target: '/' | '/admin' | null = null;
    if (prev === 'signedOut' && status === 'signedIn') target = isAdmin ? '/admin' : '/';
    else if (prev === 'signedIn' && status === 'signedOut') target = '/';
    if (!target) return;
    // Wait a tick: the guards above switch which screens exist (e.g. an admin signing out re-enables the
    // marketplace). Navigating in the same tick resolves "/" against the old screens and lands on "/(auth)".
    const timer = setTimeout(() => router.replace(target), 0);
    return () => clearTimeout(timer);
  }, [status, isAdmin]);

  if (status === 'loading') return null;

  return (
    <Stack screenOptions={{ headerBackButtonDisplayMode: 'minimal' }}>
      {/*
        Every guard names where to go when it hides its screens. Without `redirectTo`, Expo Router falls back to the
        first available route in *folder* (alphabetical) order, which is "(auth)" — a group with no page of its own,
        so an admin signing out ended on "Unmatched Route".
      */}
      <Stack.Protected guard={!isAdmin} redirectTo="/admin">
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="auction/[id]" options={{ title: '' }} />
        <Stack.Screen name="category/[slug]" options={{ title: '' }} />
      </Stack.Protected>

      {/* Admins only work in the console: no marketplace or bidding screens. */}
      <Stack.Protected guard={isAdmin} redirectTo="/">
        <Stack.Screen name="admin" options={{ headerShown: false }} />
      </Stack.Protected>

      <Stack.Screen
        name="account"
        options={({ navigation }) => ({
          title: 'Account',
          // Opened directly (e.g. after a reload) there is nothing to go back to: offer a way home instead.
          headerLeft: navigation.canGoBack() ? undefined : () => <HomeButton />,
        })}
      />

      {/* Sign-in screens exist only while signed out (they close themselves on login). */}
      <Stack.Protected guard={status === 'signedOut'} redirectTo="/">
        <Stack.Screen name="(auth)" options={{ headerShown: false, presentation: 'modal' }} />
      </Stack.Protected>
    </Stack>
  );
}

/** Back arrow to the user's home screen ("/" redirects admins to the dashboard). */
function HomeButton() {
  const c = useTheme();
  return (
    <Pressable accessibilityLabel="Back to home" hitSlop={8} onPress={() => router.replace('/')} style={{ marginRight: 16 }}>
      <Ionicons name="arrow-back" size={22} color={c.text} />
    </Pressable>
  );
}
