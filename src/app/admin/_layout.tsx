import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Stack, usePathname } from 'expo-router';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { AccountMenu } from '@/components/account-menu';
import { useIsWide } from '@/components/admin/ui';
import { Text } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

const NAV: { href: string; label: string; icon: IconName; match: (p: string) => boolean }[] = [
  { href: '/admin', label: 'Dashboard', icon: 'speedometer-outline', match: (p) => p === '/admin' || p === '/admin/' },
  { href: '/admin/auctions', label: 'Auctions', icon: 'hammer-outline', match: (p) => p.startsWith('/admin/auction') },
  { href: '/admin/product/new', label: 'New product', icon: 'add-circle-outline', match: (p) => p === '/admin/product/new' },
  { href: '/admin/products', label: 'Products', icon: 'cube-outline', match: (p) => p.startsWith('/admin/product') && p !== '/admin/product/new' },
  { href: '/admin/users', label: 'Users', icon: 'people-outline', match: (p) => p.startsWith('/admin/user') },
  { href: '/admin/categories', label: 'Categories', icon: 'grid-outline', match: (p) => p.startsWith('/admin/categories') },
  { href: '/admin/conditions', label: 'Conditions', icon: 'ribbon-outline', match: (p) => p.startsWith('/admin/conditions') },
];

export default function AdminLayout() {
  const c = useTheme();
  const wide = useIsWide();

  const stack = (
    <Stack
      screenOptions={{
        headerBackButtonDisplayMode: 'minimal',
        headerTitleStyle: { fontWeight: '700', color: c.text },
        headerStyle: { backgroundColor: c.surface },
        headerShadowVisible: true,
        // Native iOS/Android headers already inset their right item; the web header does not.
        headerRight: () => (
          <View style={{ marginRight: Platform.OS === 'web' ? Spacing.lg : 0 }}>
            <AccountMenu />
          </View>
        ),
        contentStyle: { backgroundColor: c.background },
      }}>
      {/* The dashboard is the admin's home screen, so it has no back button. */}
      <Stack.Screen name="index" options={{ title: 'Dashboard', headerBackVisible: false }} />
      <Stack.Screen name="auctions" options={{ title: 'Auctions' }} />
      <Stack.Screen name="auction/[id]" options={{ title: 'Auction' }} />
      <Stack.Screen name="products" options={{ title: 'Products' }} />
      <Stack.Screen name="product/new" options={{ title: 'New product' }} />
      <Stack.Screen name="product/[id]" options={{ title: 'Product' }} />
      <Stack.Screen name="users" options={{ title: 'Users' }} />
      <Stack.Screen name="user/[id]" options={{ title: 'User' }} />
      <Stack.Screen name="categories" options={{ title: 'Categories' }} />
      <Stack.Screen name="conditions" options={{ title: 'Conditions' }} />
    </Stack>
  );

  if (!wide) return stack;
  return (
    <View style={[styles.shell, { backgroundColor: c.background }]}>
      <Sidebar />
      <View style={{ flex: 1 }}>{stack}</View>
    </View>
  );
}

function Sidebar() {
  const c = useTheme();
  const pathname = usePathname();
  return (
    <View style={[styles.sidebar, { backgroundColor: c.surface, borderRightColor: c.border }]}>
      <View style={styles.brand}>
        <View style={[styles.logo, { backgroundColor: c.primary }]}>
          <Ionicons name="hammer" size={18} color={c.primaryText} />
        </View>
        <View>
          <Text variant="label" style={{ fontSize: 15 }}>
            Auction
          </Text>
          <Text variant="caption" tone="textSecondary">
            Administrator
          </Text>
        </View>
      </View>

      <Text variant="caption" tone="textSecondary" style={styles.groupLabel}>
        Manage
      </Text>
      <View style={{ gap: 2 }}>
        {NAV.map((item) => (
          <NavItem key={item.href} {...item} active={item.match(pathname)} />
        ))}
      </View>

      <View style={{ flex: 1 }} />
      <View style={[styles.divider, { backgroundColor: c.border }]} />
      <NavItem href="/account" label="Account settings" icon="person-circle-outline" active={pathname === '/account'} />
    </View>
  );
}

function NavItem({ href, label, icon, active }: { href: string; label: string; icon: IconName; active: boolean }) {
  const c = useTheme();
  const color = active ? c.primary : c.textSecondary;
  return (
    <Pressable
      accessibilityRole="link"
      accessibilityState={{ selected: active }}
      onPress={() => router.navigate(href as never)}
      style={({ hovered }: { hovered?: boolean }) => [
        styles.nav,
        active ? { backgroundColor: c.primarySoft } : hovered ? { backgroundColor: c.surfaceMuted } : null,
      ]}>
      <Ionicons name={active ? (icon.replace('-outline', '') as IconName) : icon} size={18} color={color} />
      <Text variant="label" style={{ color: active ? c.primary : c.text, fontWeight: active ? '700' : '500', fontSize: 14 }}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  shell: { flex: 1, flexDirection: 'row' },
  sidebar: { width: 248, borderRightWidth: StyleSheet.hairlineWidth, padding: Spacing.lg, gap: Spacing.sm },
  brand: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing.sm, marginBottom: Spacing.md },
  logo: { width: 36, height: 36, borderRadius: Radius.md, alignItems: 'center', justifyContent: 'center' },
  groupLabel: { textTransform: 'uppercase', letterSpacing: 0.6, fontWeight: '600', fontSize: 11, paddingHorizontal: Spacing.md },
  nav: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingHorizontal: Spacing.md, paddingVertical: 10, borderRadius: Radius.md },
  divider: { height: StyleSheet.hairlineWidth, marginVertical: Spacing.sm },
});
