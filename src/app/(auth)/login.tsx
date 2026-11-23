import { Link } from 'expo-router';
import { useState } from 'react';

import { FormScreen } from '@/components/form-screen';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { errorMessage } from '@/lib/errors';
import { useAuth } from '@/store/auth';

export default function LoginScreen() {
  const login = useAuth((s) => s.login);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);

  async function submit() {
    if (!email || !password) return setError('Enter your email and password.');
    setBusy(true);
    setError(undefined);
    try {
      await login(email, password); // the (auth) group unmounts once signed in
    } catch (e) {
      setError(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <FormScreen>
      <Text variant="title">Welcome back</Text>
      <Text tone="textSecondary">Sign in to bid, track your auctions and get outbid alerts.</Text>
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        textContentType="username"
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="current-password"
        textContentType="password"
        onSubmitEditing={submit}
        returnKeyType="go"
      />
      {error ? <Text tone="danger">{error}</Text> : null}
      <Button title="Sign in" onPress={submit} loading={busy} />
      <Link href="/register" replace style={{ alignSelf: 'center' }}>
        <Text tone="primary" variant="label">
          New here? Create an account
        </Text>
      </Link>
    </FormScreen>
  );
}
