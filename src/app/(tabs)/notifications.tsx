import Ionicons from '@expo/vector-icons/Ionicons';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { router, useIsFocused } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { meApi } from '@/api/endpoints';
import { qk } from '@/api/keys';
import { usePagedList } from '@/api/paging';
import type { AppNotification, NotificationType } from '@/api/types';
import { PagedList } from '@/components/list';
import { SignInPrompt } from '@/components/sign-in-prompt';
import { Card } from '@/components/ui/card';
import { EmptyView } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { NOTIFICATION_POLL_MS } from '@/lib/config';
import { timeAgo } from '@/lib/time';
import { useRefetchOnFocus } from '@/hooks/use-refetch-on-focus';
import { useAuth } from '@/store/auth';

const ICON: Record<NotificationType, [React.ComponentProps<typeof Ionicons>['name'], ThemeColor]> = {
  OUTBID: ['trending-up', 'warning'],
  AUCTION_WON: ['trophy', 'success'],
  AUCTION_LOST: ['close-circle', 'textSecondary'],
  AUCTION_CANCELLED: ['ban', 'danger'],
};

export default function NotificationsScreen() {
  const signedIn = useAuth((s) => s.status === 'signedIn');
  if (!signedIn) return <SignInPrompt message="Get alerts when you are outbid, win, or an auction is cancelled." />;
  return <NotificationList />;
}

function NotificationList() {
  const c = useTheme();
  const qc = useQueryClient();
  // Poll only while this screen is visible; the tab stays mounted in the background after the first visit.
  const focused = useIsFocused();
  const list = usePagedList<AppNotification>(qk.me.notifications, (p) => meApi.notifications(p), {
    refetchInterval: focused ? NOTIFICATION_POLL_MS : false,
  });
  useRefetchOnFocus(list.refetch);
  const markRead = useMutation({
    mutationFn: meApi.markRead,
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.me.notifications }),
  });

  function open(n: AppNotification) {
    if (!n.readAt) markRead.mutate(n.id);
    if (n.data?.auctionId) router.push(`/auction/${n.data.auctionId}`);
  }

  return (
    <PagedList
      query={list}
      keyExtractor={(n) => n.id}
      renderItem={({ item }) => {
        const [name, tone] = ICON[item.type] ?? ['notifications', 'textSecondary'];
        return (
          <Card onPress={() => open(item)} style={!item.readAt ? { borderColor: c.primary } : undefined}>
            <View style={styles.row}>
              <Ionicons name={name} size={22} color={c[tone]} />
              <View style={{ flex: 1, gap: 2 }}>
                <View style={styles.title}>
                  <Text variant="label" style={{ flex: 1 }}>
                    {item.title}
                  </Text>
                  {!item.readAt ? <View style={[styles.dot, { backgroundColor: c.primary }]} /> : null}
                </View>
                <Text tone="textSecondary">{item.message}</Text>
                <Text variant="caption" tone="textSecondary">
                  {timeAgo(item.createdAt)}
                </Text>
              </View>
            </View>
          </Card>
        );
      }}
      empty={<EmptyView title="No alerts" message="You'll be notified here when you're outbid or an auction you joined ends." />}
    />
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.md, alignItems: 'flex-start' },
  title: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  dot: { width: 8, height: 8, borderRadius: 4 },
});
