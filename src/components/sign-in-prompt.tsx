import { router } from 'expo-router';

import { Button } from '@/components/ui/button';
import { EmptyView } from '@/components/ui/states';

export function SignInPrompt({ message }: { message: string }) {
  return (
    <EmptyView
      title="Sign in to continue"
      message={message}
      action={<Button title="Sign in" onPress={() => router.push('/login')} style={{ minWidth: 180 }} />}
    />
  );
}
