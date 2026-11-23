import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { adminApi } from '@/api/endpoints';
import { qk } from '@/api/keys';
import { EmptyRow, IconBadge, ListRow, Section, SectionBody, StatCard, useIsWide } from '@/components/admin/ui';
import { Avatar } from '@/components/ui/avatar';
import { UserStatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { InfoRow } from '@/components/ui/row';
import { ErrorView, LoadingView } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { confirm, notify } from '@/lib/confirm';
import { errorMessage } from '@/lib/errors';
import { formatMoney } from '@/lib/money';
import { formatDateTime } from '@/lib/time';

export default function AdminUserScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const wide = useIsWide();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: qk.admin.user(id), queryFn: () => adminApi.user(id) });
  const toggle = useMutation({
    mutationFn: (status: 'ACTIVE' | 'BLOCKED') => adminApi.setUserStatus(id, status),
    onSuccess: () => void qc.invalidateQueries({ queryKey: qk.admin.all }),
    onError: (e) => notify('Could not update user', errorMessage(e)),
  });

  if (q.isPending) return <LoadingView />;
  if (q.isError) return <ErrorView error={q.error} onRetry={() => void q.refetch()} />;
  const { user, recentBids, wins } = q.data;
  const blocked = user.status === 'BLOCKED';
  const wonTotal = wins.reduce((sum, w) => sum + Number(w.winningAmount), 0);

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Stack.Screen options={{ title: user.name }} />

      <Card style={styles.hero}>
        <Avatar name={user.name} size={64} />
        <View style={{ flex: 1, minWidth: 200, gap: 4 }}>
          <Text variant="title" numberOfLines={1}>
            {user.name}
          </Text>
          <Text tone="textSecondary">{user.email}</Text>
          <View style={styles.badges}>
            <UserStatusBadge status={user.status} />
            <Text variant="caption" tone="textSecondary">
              Joined {formatDateTime(user.createdAt)}
            </Text>
          </View>
        </View>
      </Card>

      <View style={styles.stats}>
        <StatCard icon="trophy-outline" tone="success" label="Auctions won" value={wins.length} style={styles.stat} />
        <StatCard icon="cash-outline" tone="primary" label="Total won" value={formatMoney(String(wonTotal))} style={styles.stat} />
        <StatCard icon="pricetags-outline" tone="info" label="Recent bids" value={recentBids.length} style={styles.stat} />
      </View>

      <View style={[styles.columns, wide && { flexDirection: 'row', alignItems: 'flex-start' }]}>
        <Section title="Wins" count={wins.length} style={wide ? styles.column : undefined}>
          {wins.length === 0 ? <EmptyRow text="No auctions won yet." /> : null}
          {wins.map((w, i) => (
            <ListRow
              key={w.id}
              leading={<IconBadge icon="trophy-outline" tone="success" size={32} />}
              title={formatMoney(w.winningAmount)}
              subtitle={formatDateTime(w.createdAt)}
              onPress={() => router.push(`/admin/auction/${w.auctionId}`)}
              last={i === wins.length - 1}
            />
          ))}
        </Section>

        <Section title="Recent bids" count={recentBids.length} style={wide ? styles.column : undefined}>
          {recentBids.length === 0 ? <EmptyRow text="No bids yet." /> : null}
          {recentBids.map((b, i) => (
            <ListRow
              key={b.id}
              leading={<IconBadge icon="pricetag-outline" tone="info" size={32} />}
              title={formatMoney(b.amount)}
              subtitle={formatDateTime(b.createdAt)}
              onPress={() => router.push(`/admin/auction/${b.auctionId}`)}
              last={i === recentBids.length - 1}
            />
          ))}
        </Section>
      </View>

      <Section title="Contact details">
        <SectionBody>
          <InfoRow label="Email" value={user.email} />
          <InfoRow label="Phone" value={user.phone} />
        </SectionBody>
      </Section>

      <Section title={blocked ? 'Account blocked' : 'Danger zone'} tone={blocked ? undefined : 'danger'}>
        <SectionBody style={styles.danger}>
          <Text tone="textSecondary" style={{ flex: 1, minWidth: 220 }}>
            {blocked
              ? 'This user cannot sign in or bid. Unblock to restore access.'
              : 'Blocking stops this user from signing in or bidding. Their bids are skipped when auctions close.'}
          </Text>
          <Button
            title={blocked ? 'Unblock user' : 'Block user'}
            variant={blocked ? 'primary' : 'danger'}
            loading={toggle.isPending}
            style={{ minWidth: 160 }}
            onPress={() =>
              blocked
                ? toggle.mutate('ACTIVE')
                : confirm(
                    'Block this user?',
                    'They cannot log in or bid, and their bids are skipped when auctions close.',
                    () => toggle.mutate('BLOCKED'),
                    'Block',
                    { destructive: true },
                  )
            }
          />
        </SectionBody>
      </Section>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: Spacing.xl, gap: Spacing.lg, width: '100%', maxWidth: 960, alignSelf: 'center' },
  hero: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.lg, padding: Spacing.xl },
  badges: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, flexWrap: 'wrap' },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
  stat: { flexBasis: 180, flexGrow: 1 },
  columns: { gap: Spacing.lg },
  column: { flex: 1, minWidth: 0 },
  danger: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.md },
});
