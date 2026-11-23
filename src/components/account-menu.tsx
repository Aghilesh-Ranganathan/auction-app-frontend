import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Modal, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Avatar } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { Radius, Shadow, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { confirm } from '@/lib/confirm';
import { useAuth } from '@/store/auth';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

/** Header-right profile button: avatar that opens an account dropdown, or "Sign in" when signed out. */
export function AccountMenu() {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const user = useAuth((s) => s.user);
  const status = useAuth((s) => s.status);
  const logout = useAuth((s) => s.logout);
  const [open, setOpen] = useState(false);

  if (status !== 'signedIn' || !user) {
    return <Button title="Sign in" size="sm" onPress={() => router.push('/login')} />;
  }

  const go = (href: string) => {
    setOpen(false);
    router.push(href as never);
  };
  const signOut = () => {
    setOpen(false);
    // Let the menu finish closing first: iOS cannot present a second modal mid-dismiss.
    setTimeout(
      () => confirm('Sign out?', 'You will need to sign in again to bid.', () => void logout(), 'Sign out', { destructive: true }),
      Platform.OS === 'ios' ? 350 : 0,
    );
  };
  const isAdmin = user.role === 'ADMIN';

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Account menu"
        hitSlop={8}
        onPress={() => setOpen(true)}
        style={({ pressed }) => [styles.trigger, { opacity: pressed ? 0.7 : 1 }]}>
        <Avatar name={user.name} size={34} />
      </Pressable>

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} accessibilityLabel="Close menu" />
        <View style={[styles.menu, Shadow.popover, { top: insets.top + 56, backgroundColor: c.surface, borderColor: c.border }]}>
          <View style={styles.header}>
            <Avatar name={user.name} size={44} />
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="label" numberOfLines={1} style={{ fontSize: 15 }}>
                {user.name}
              </Text>
              <Text variant="caption" tone="textSecondary" numberOfLines={1}>
                {user.email}
              </Text>
            </View>
          </View>
          <View style={{ paddingHorizontal: Spacing.lg, paddingBottom: Spacing.md }}>
            <Badge label={isAdmin ? 'Administrator' : 'Bidder'} tone={isAdmin ? 'info' : 'neutral'} />
          </View>
          <View style={[styles.divider, { backgroundColor: c.border }]} />
          <MenuItem icon="person-outline" label="Account settings" onPress={() => go('/account')} />
          {isAdmin ? <MenuItem icon="shield-checkmark-outline" label="Admin console" onPress={() => go('/admin')} /> : null}
          <View style={[styles.divider, { backgroundColor: c.border }]} />
          <MenuItem icon="log-out-outline" label="Sign out" danger onPress={signOut} />
        </View>
      </Modal>
    </>
  );
}

function MenuItem({ icon, label, onPress, danger }: { icon: IconName; label: string; onPress: () => void; danger?: boolean }) {
  const c = useTheme();
  const color = danger ? c.danger : c.text;
  return (
    <Pressable
      accessibilityRole="menuitem"
      onPress={onPress}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        styles.item,
        (pressed || hovered) && { backgroundColor: c.surfaceMuted },
      ]}>
      <Ionicons name={icon} size={18} color={color} />
      <Text variant="body" style={{ color, fontWeight: '500' }}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  trigger: { borderRadius: Radius.pill },
  menu: {
    position: 'absolute',
    right: Spacing.md,
    width: 264,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: Spacing.xs,
    overflow: 'hidden',
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.lg, paddingBottom: Spacing.sm },
  divider: { height: StyleSheet.hairlineWidth, marginVertical: Spacing.xs },
  item: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md },
});
