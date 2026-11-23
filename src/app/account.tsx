import Ionicons from '@expo/vector-icons/Ionicons';
import { useMutation } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { ApiError } from '@/api/client';
import { meApi } from '@/api/endpoints';
import { FormScreen } from '@/components/form-screen';
import { SignInPrompt } from '@/components/sign-in-prompt';
import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { InfoRow } from '@/components/ui/row';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { API_URL } from '@/lib/config';
import { confirm } from '@/lib/confirm';
import { errorMessage } from '@/lib/errors';
import { useAuth } from '@/store/auth';

export default function AccountScreen() {
  const user = useAuth((s) => s.user);
  const status = useAuth((s) => s.status);
  if (status !== 'signedIn' || !user) return <SignInPrompt message="Sign in or create an account to start bidding." />;
  return <Account />;
}

function Account() {
  const c = useTheme();
  const user = useAuth((s) => s.user)!;
  const setUser = useAuth((s) => s.setUser);
  const logout = useAuth((s) => s.logout);
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(user.name);
  const [phone, setPhone] = useState(user.phone);
  const isAdmin = user.role === 'ADMIN';

  const save = useMutation({
    mutationFn: () => {
      const body: { name?: string; phone?: string } = {};
      if (name.trim() !== user.name) body.name = name.trim();
      if (phone.trim() !== user.phone) body.phone = phone.trim();
      return meApi.updateProfile(body);
    },
    onSuccess: (u) => {
      setUser(u);
      setEditing(false);
    },
  });
  const fieldErrors = save.error instanceof ApiError ? save.error.fieldErrors : {};

  const cancelEdit = () => {
    setName(user.name);
    setPhone(user.phone);
    save.reset();
    setEditing(false);
  };

  return (
    <FormScreen>
      <View style={styles.hero}>
        <Avatar name={user.name} size={72} />
        <View style={{ flex: 1, gap: Spacing.xs }}>
          <Text variant="title" numberOfLines={1}>
            {user.name}
          </Text>
          <Text tone="textSecondary" numberOfLines={1}>
            {user.email}
          </Text>
          <Badge label={isAdmin ? 'Administrator' : 'Bidder'} tone={isAdmin ? 'info' : 'neutral'} />
        </View>
      </View>

      {editing ? (
        <Card>
          <Text variant="heading">Edit profile</Text>
          <TextField label="Full name" value={name} onChangeText={setName} error={fieldErrors.name} />
          <TextField label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" error={fieldErrors.phone} />
          {save.error && !Object.keys(fieldErrors).length ? <Text tone="danger">{errorMessage(save.error)}</Text> : null}
          <View style={styles.actions}>
            <Button title="Cancel" variant="secondary" onPress={cancelEdit} style={{ flex: 1 }} />
            <Button
              title="Save changes"
              loading={save.isPending}
              disabled={name.trim() === user.name && phone.trim() === user.phone}
              onPress={() => save.mutate()}
              style={{ flex: 1 }}
            />
          </View>
        </Card>
      ) : (
        <Card>
          <View style={styles.cardHeader}>
            <Text variant="heading">Personal details</Text>
            <Button title="Edit" variant="ghost" size="sm" onPress={() => setEditing(true)} />
          </View>
          <InfoRow label="Email" value={user.email} />
          <InfoRow label="Phone" value={user.phone} />
          <InfoRow label="Member since" value={new Date(user.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} />
        </Card>
      )}

      <Card style={{ padding: 0, gap: 0 }}>
        {isAdmin ? <LinkRow icon="shield-checkmark-outline" label="Admin console" onPress={() => router.push('/admin')} /> : null}
        {!isAdmin ? <LinkRow icon="pricetags-outline" label="My bids" onPress={() => router.push('/activity')} /> : null}
        {!isAdmin ? <LinkRow icon="notifications-outline" label="Alerts" onPress={() => router.push('/notifications')} /> : null}
        <LinkRow
          icon="log-out-outline"
          label="Sign out"
          danger
          last
          onPress={() => confirm('Sign out?', 'You will need to sign in again to bid.', () => void logout(), 'Sign out', { destructive: true })}
        />
      </Card>

      <Text variant="caption" tone="textSecondary" style={{ textAlign: 'center', color: c.textSecondary }}>
        Connected to {API_URL}
      </Text>
    </FormScreen>
  );
}

function LinkRow({
  icon,
  label,
  onPress,
  danger,
  last,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  onPress: () => void;
  danger?: boolean;
  last?: boolean;
}) {
  const c = useTheme();
  const color = danger ? c.danger : c.text;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [
        styles.linkRow,
        !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
        pressed && { backgroundColor: c.surfaceMuted },
      ]}>
      <Ionicons name={icon} size={20} color={color} />
      <Text style={{ flex: 1, color, fontWeight: '500' }}>{label}</Text>
      {!danger ? <Ionicons name="chevron-forward" size={18} color={c.textSecondary} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: 'row', alignItems: 'center', gap: Spacing.lg, paddingVertical: Spacing.sm },
  cardHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  actions: { flexDirection: 'row', gap: Spacing.md },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.lg },
});
