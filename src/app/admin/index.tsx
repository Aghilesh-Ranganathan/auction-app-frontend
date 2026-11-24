import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { adminApi } from '@/api/endpoints';
import { qk } from '@/api/keys';
import { AdminMaxWidth, EmptyRow, IconBadge, ListRow, PageIntro, Section, StatCard, useIsWide, type Tone } from '@/components/admin/ui';
import { Avatar } from '@/components/ui/avatar';
import { ErrorView, LoadingView } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatMoney } from '@/lib/money';
import { timeAgo } from '@/lib/time';

type IconName = React.ComponentProps<typeof IconBadge>['icon'];

export default function AdminDashboard() {
  const c = useTheme();
  const wide = useIsWide();
  const q = useQuery({ queryKey: qk.admin.dashboard, queryFn: adminApi.dashboard, refetchInterval: 30_000 });
  if (q.isPending) return <LoadingView />;
  if (q.isError) return <ErrorView error={q.error} onRetry={() => void q.refetch()} />;
  const d = q.data;

  const stats: { label: string; value: number; icon: IconName; tone: Tone; href: string }[] = [
    { label: 'Live auctions', value: d.activeAuctions, icon: 'flash-outline', tone: 'success', href: '/admin/auctions' },
    { label: 'Completed auctions', value: d.completedAuctions, icon: 'checkmark-done-outline', tone: 'primary', href: '/admin/auctions' },
    { label: 'Ended with no bids', value: d.auctionsWithNoBids, icon: 'remove-circle-outline', tone: 'warning', href: '/admin/auctions' },
    { label: 'Products', value: d.totalProducts, icon: 'cube-outline', tone: 'info', href: '/admin/products' },
    { label: 'Categories', value: d.totalCategories, icon: 'grid-outline', tone: 'neutral', href: '/admin/categories' },
    { label: 'Registered users', value: d.totalUsers, icon: 'people-outline', tone: 'primary', href: '/admin/users' },
  ];

  const manage: { label: string; hint: string; icon: IconName; href: string }[] = [
    { label: 'Auctions', hint: 'Monitor, inspect and cancel auctions', icon: 'hammer-outline', href: '/admin/auctions' },
    { label: 'New product', hint: 'Create a draft listing to auction', icon: 'add-circle-outline', href: '/admin/product/new' },
    { label: 'Products', hint: 'Edit and publish listings', icon: 'cube-outline', href: '/admin/products' },
    { label: 'Users', hint: 'Review bidders and block accounts', icon: 'people-outline', href: '/admin/users' },
    { label: 'Categories', hint: 'Organise the catalogue', icon: 'grid-outline', href: '/admin/categories' },
    { label: 'Conditions', hint: 'Add or hide product conditions', icon: 'ribbon-outline', href: '/admin/conditions' },
  ];

  return (
    <ScrollView
      contentContainerStyle={styles.page}
      refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} tintColor={c.primary} />}>
      <PageIntro
        title="Overview"
        subtitle="A live snapshot of your marketplace. Refreshes every 30 seconds."
      />

      <View style={styles.grid}>
        {stats.map((s) => (
          <StatCard
            key={s.label}
            icon={s.icon}
            tone={s.tone}
            label={s.label}
            value={s.value.toLocaleString('en-IN')}
            onPress={() => router.push(s.href as never)}
            style={{ flexBasis: wide ? '30%' : '45%', flexGrow: 1 }}
          />
        ))}
      </View>

      {!wide ? (
        <Section title="Manage">
          {manage.map((m, i) => (
            <ListRow
              key={m.href}
              leading={<IconBadge icon={m.icon} tone="primary" size={36} />}
              title={m.label}
              subtitle={m.hint}
              onPress={() => router.push(m.href as never)}
              last={i === manage.length - 1}
            />
          ))}
        </Section>
      ) : null}

      <View style={[styles.columns, wide && { flexDirection: 'row', alignItems: 'flex-start' }]}>
        <Section title="Recent bids" count={d.recentBids.length} style={wide ? styles.column : undefined}>
          {d.recentBids.length === 0 ? <EmptyRow text="No bids yet." /> : null}
          {d.recentBids.map((b, i) => (
            <ListRow
              key={b.id}
              leading={<Avatar name={b.user.name} size={32} />}
              title={b.user.name}
              subtitle={timeAgo(b.createdAt)}
              trailing={
                <Text variant="label" style={{ fontVariant: ['tabular-nums'], fontSize: 14 }}>
                  {formatMoney(b.amount)}
                </Text>
              }
              onPress={() => router.push(`/admin/auction/${b.auctionId}`)}
              last={i === d.recentBids.length - 1}
            />
          ))}
        </Section>

        <Section title="Recent winners" count={d.recentWinners.length} style={wide ? styles.column : undefined}>
          {d.recentWinners.length === 0 ? <EmptyRow text="No winners yet." /> : null}
          {d.recentWinners.map((w, i) => (
            <ListRow
              key={w.id}
              leading={<Avatar name={w.user.name} size={32} />}
              title={w.user.name}
              subtitle={`Won ${timeAgo(w.createdAt)}`}
              trailing={
                <Text variant="label" tone="success" style={{ fontVariant: ['tabular-nums'], fontSize: 14 }}>
                  {formatMoney(w.winningAmount)}
                </Text>
              }
              onPress={() => router.push(`/admin/auction/${w.auctionId}`)}
              last={i === d.recentWinners.length - 1}
            />
          ))}
        </Section>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: Spacing.xl, gap: Spacing.xl, width: '100%', maxWidth: AdminMaxWidth, alignSelf: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
  columns: { gap: Spacing.lg },
  column: { flex: 1, alignSelf: 'stretch', minWidth: 0 },
});
