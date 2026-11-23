import { router, Stack } from 'expo-router';

import { Button } from '@/components/ui/button';

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerLeft: () => <Button title="Close" variant="ghost" size="sm" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />,
      }}>
      <Stack.Screen name="login" options={{ title: 'Sign in' }} />
      <Stack.Screen name="register" options={{ title: 'Create account' }} />
    </Stack>
  );
}
