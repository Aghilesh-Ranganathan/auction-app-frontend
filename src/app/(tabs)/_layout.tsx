import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router/js-tabs';
import { StyleSheet, type ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useUnreadCount } from '@/api/hooks';
import { AccountMenu } from '@/components/account-menu';
import { useTheme } from '@/hooks/use-theme';
import { useIsAdmin } from '@/store/auth';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
/** Outline icon normally, filled when the tab is active. */
function icon(outline: IconName, filled: IconName) {
  return function TabIcon({ color, size, focused }: { color: ColorValue; size: number; focused: boolean }) {
    return <Ionicons name={focused ? filled : outline} color={color as string} size={size - 2} />;
  };
}

/** Tab item = 5px padding + 28px icon box + 14px label + 5px padding (52px), plus breathing room. */
const TAB_BAR_HEIGHT = 60;

export default function TabsLayout() {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const unread = useUnreadCount();
  const isAdmin = useIsAdmin();
  return (
    <Tabs
      screenOptions={{
        headerTitleAlign: 'left',
        headerTitleStyle: { fontSize: 20, fontWeight: '700', color: c.text },
        headerStyle: { backgroundColor: c.surface, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border },
        headerShadowVisible: false,
        headerRight: () => <AccountMenu />,
        headerRightContainerStyle: { paddingRight: 16 },
        headerLeftContainerStyle: { paddingLeft: 16 },
        tabBarActiveTintColor: c.primary,
        tabBarInactiveTintColor: c.textSecondary,
        // The library's default 49px bar clips labels stacked under icons on web; give the content room.
        tabBarLabelStyle: { fontWeight: '600', lineHeight: 14 },
        tabBarStyle: { backgroundColor: c.surface, borderTopColor: c.border, height: TAB_BAR_HEIGHT + insets.bottom },
        tabBarBadgeStyle: { backgroundColor: c.danger, fontSize: 11, fontWeight: '700' },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Auctions', tabBarIcon: icon('hammer-outline', 'hammer') }} />
      <Tabs.Screen name="categories" options={{ title: 'Categories', tabBarIcon: icon('grid-outline', 'grid') }} />
      {/* Admins cannot bid, so they get no "My bids" tab. */}
      <Tabs.Screen
        name="activity"
        options={{ title: 'My bids', tabBarIcon: icon('pricetags-outline', 'pricetags'), href: isAdmin ? null : undefined }}
      />
      <Tabs.Screen
        name="notifications"
        options={{
          title: 'Alerts',
          tabBarIcon: icon('notifications-outline', 'notifications'),
          tabBarBadge: unread > 0 ? (unread > 99 ? '99+' : unread) : undefined,
          href: isAdmin ? null : undefined,
        }}
      />
    </Tabs>
  );
}
