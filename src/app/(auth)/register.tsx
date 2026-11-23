import { Link } from 'expo-router';
import { useState } from 'react';

import { ApiError } from '@/api/client';
import { FormScreen } from '@/components/form-screen';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { errorMessage } from '@/lib/errors';
import { useAuth } from '@/store/auth';

type Field = 'name' | 'email' | 'phone' | 'password';

// Mirrors the backend rules so most mistakes are caught before a round trip.
function validate(v: Record<Field, string>): Partial<Record<Field, string>> {
  const e: Partial<Record<Field, string>> = {};
  if (v.name.trim().length < 2) e.name = 'At least 2 characters.';
  if (!/^\S+@\S+\.\S+$/.test(v.email.trim())) e.email = 'Enter a valid email.';
  if (v.phone.replace(/\D/g, '').length < 10) e.phone = 'Enter a valid phone number.';
  if (v.password.length < 8 || !/[a-z]/i.test(v.password) || !/\d/.test(v.password))
    e.password = '8+ characters with at least one letter and one digit.';
  return e;
}

export default function RegisterScreen() {
  const register = useAuth((s) => s.register);
  const [values, setValues] = useState<Record<Field, string>>({ name: '', email: '', phone: '', password: '' });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [formError, setFormError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const set = (k: Field) => (t: string) => setValues((v) => ({ ...v, [k]: t }));

  async function submit() {
    const local = validate(values);
    setErrors(local);
    setFormError(undefined);
    if (Object.keys(local).length) return;
    setBusy(true);
    try {
      await register({ ...values, name: values.name.trim(), email: values.email.trim() });
    } catch (e) {
      if (e instanceof ApiError && e.code === 'VALIDATION_ERROR') setErrors(e.fieldErrors as typeof errors);
      else if (e instanceof ApiError && e.code === 'EMAIL_TAKEN') setErrors({ email: errorMessage(e) });
      else if (e instanceof ApiError && e.code === 'PHONE_TAKEN') setErrors({ phone: errorMessage(e) });
      else setFormError(errorMessage(e));
      setBusy(false);
    }
  }

  return (
    <FormScreen>
      <Text variant="title">Create account</Text>
      <TextField label="Full name" value={values.name} onChangeText={set('name')} error={errors.name} autoComplete="name" />
      <TextField
        label="Email"
        value={values.email}
        onChangeText={set('email')}
        error={errors.email}
        autoCapitalize="none"
        keyboardType="email-address"
        autoComplete="email"
      />
      <TextField
        label="Phone"
        value={values.phone}
        onChangeText={set('phone')}
        error={errors.phone}
        keyboardType="phone-pad"
        autoComplete="tel"
        hint="10-digit numbers get +91 automatically."
      />
      <TextField
        label="Password"
        value={values.password}
        onChangeText={set('password')}
        error={errors.password}
        secureTextEntry
        autoComplete="new-password"
        textContentType="newPassword"
      />
      {formError ? <Text tone="danger">{formError}</Text> : null}
      <Button title="Create account" onPress={submit} loading={busy} />
      <Link href="/login" replace style={{ alignSelf: 'center' }}>
        <Text tone="primary" variant="label">
          Already have an account? Sign in
        </Text>
      </Link>
    </FormScreen>
  );
}
