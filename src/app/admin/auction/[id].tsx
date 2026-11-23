import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { adminApi } from '@/api/endpoints';
import { qk } from '@/api/keys';
import { usePagedList } from '@/api/paging';
import type { AdminBid } from '@/api/types';
import { EmptyRow, ListRow, Section, SectionBody, StatCard, useIsWide } from '@/components/admin/ui';
import { Countdown } from '@/components/countdown';
import { Avatar } from '@/components/ui/avatar';
import { AuctionStatusBadge, Badge, UserStatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { InfoRow } from '@/components/ui/row';
import { ErrorView, LoadingView } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { confirm } from '@/lib/confirm';
import { errorMessage } from '@/lib/errors';
import { formatMoney } from '@/lib/money';
import { formatDateTime } from '@/lib/time';

const FINAL = ['COMPLETED', 'NO_BIDS', 'RESERVE_NOT_MET', 'CANCELLED'];

export default function AdminAuctionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useTheme();
  const wide = useIsWide();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: qk.admin.auction(id), queryFn: () => adminApi.auction(id) });
  const bids = usePagedList<AdminBid>(qk.admin.auctionBids(id), (p) => adminApi.auctionBids(id, p));
  const finalized = !!q.data && FINAL.includes(q.data.status);
  const result = useQuery({ queryKey: qk.admin.auctionResult(id), queryFn: () => adminApi.auctionResult(id), enabled: finalized });

  const [cancelling, setCancelling] = useState(false);
  const [reason, setReason] = useState('');
  const cancel = useMutation({
    mutationFn: () => adminApi.cancelAuction(id, reason.trim()),
    onSuccess: () => {
      setCancelling(false);
      void qc.invalidateQueries({ queryKey: qk.admin.all });
      void qc.invalidateQueries({ queryKey: qk.auction(id) });
    },
  });

  if (q.isPending) return <LoadingView />;
  if (q.isError) return <ErrorView error={q.error} onRetry={() => void q.refetch()} />;
  const a = q.data;
  const r = result.data;
  const image = a.product.images[0]?.imageUrl;
  const open = a.status === 'ACTIVE' || a.status === 'SCHEDULED';

  return (
    <ScrollView
      contentContainerStyle={styles.page}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl
          refreshing={q.isRefetching}
          onRefresh={() => {
            void q.refetch();
            void bids.refetch();
          }}
          tintColor={c.primary}
        />
      }>
      <Stack.Screen options={{ title: a.product.name }} />

      <Card style={styles.hero}>
        <Image source={image} style={[styles.heroImage, { backgroundColor: c.surfaceMuted }]} contentFit="cover" />
        <View style={{ flex: 1, minWidth: 220, gap: Spacing.xs }}>
          <View style={styles.badges}>
            <AuctionStatusBadge status={a.status} />
            <Text variant="caption" tone="textSecondary">
              {a.product.category.name}
            </Text>
          </View>
          <Text variant="title" numberOfLines={2}>
            {a.product.name}
          </Text>
          <Countdown status={a.status} startsAt={a.startsAt} endsAt={a.endsAt} variant="label" />
        </View>
        <Button title="Open product" variant="secondary" size="sm" onPress={() => router.push(`/admin/product/${a.product.id}`)} />
      </Card>

      <View style={styles.stats}>
        <StatCard
          icon="trending-up-outline"
          tone="success"
          label={a.currentHighestBid ? 'Current bid' : 'Starting price'}
          value={formatMoney(a.currentHighestBid ?? a.startingPrice)}
          style={styles.stat}
        />
        <StatCard icon="people-outline" tone="primary" label="Bids placed" value={a.bidCount} style={styles.stat} />
        <StatCard
          icon="shield-checkmark-outline"
          tone={!a.reservePrice ? 'neutral' : a.reserveMet ? 'success' : 'warning'}
          label={!a.reservePrice ? 'No reserve' : a.reserveMet ? 'Reserve met' : 'Reserve not met yet'}
          value={a.reservePrice ? formatMoney(a.reservePrice) : '—'}
          style={styles.stat}
        />
      </View>

      <View style={[styles.columns, wide && { flexDirection: 'row', alignItems: 'flex-start' }]}>
        <View style={[{ gap: Spacing.lg }, wide && styles.column]}>
          <Section title="Auction terms">
            <SectionBody>
              <InfoRow label="Starting price" value={formatMoney(a.startingPrice)} />
              <InfoRow label="Minimum increment" value={formatMoney(a.minimumIncrement)} />
              <InfoRow label="Reserve" value={a.reservePrice ? formatMoney(a.reservePrice) : 'None'} />
              <InfoRow label="Starts" value={formatDateTime(a.startsAt)} />
              <InfoRow label="Ends" value={formatDateTime(a.endsAt)} />
            </SectionBody>
          </Section>

          {finalized && r ? (
            <Section title="Result">
              <SectionBody>
                {r.winner ? (
                  <>
                    <View style={styles.winner}>
                      <Avatar name={r.winner.user.name} size={40} />
                      <View style={{ flex: 1 }}>
                        <Text variant="label" style={{ fontSize: 15 }}>
                          {r.winner.user.name}
                        </Text>
                        <Text variant="caption" tone="textSecondary">
                          Winner
                        </Text>
                      </View>
                      <Text variant="heading" tone="success">
                        {formatMoney(r.winner.amount)}
                      </Text>
                    </View>
                    <InfoRow label="Email" value={r.winner.user.email} />
                    <InfoRow label="Phone" value={r.winner.user.phone} />
                  </>
                ) : (
                  <Text tone="textSecondary">This auction ended without a winner.</Text>
                )}
                {r.cancellation ? <InfoRow label="Cancel reason" value={r.cancellation.reason} /> : null}
                {r.skippedBids.length ? (
                  <Badge label={`${r.skippedBids.length} bid(s) skipped — blocked bidders`} tone="warning" />
                ) : null}
              </SectionBody>
            </Section>
          ) : null}

          {open ? (
            <Section title="Danger zone" tone="danger">
              <SectionBody>
                {cancelling ? (
                  <>
                    <Text tone="textSecondary">This is final. Bidders are notified and the product is archived.</Text>
                    <TextField label="Reason (5–500 characters)" value={reason} onChangeText={setReason} multiline />
                    {cancel.error ? <Text tone="danger">{errorMessage(cancel.error)}</Text> : null}
                    <View style={styles.actions}>
                      <Button title="Keep auction" variant="secondary" onPress={() => setCancelling(false)} style={{ flex: 1 }} />
                      <Button
                        title="Cancel auction"
                        variant="danger"
                        loading={cancel.isPending}
                        disabled={reason.trim().length < 5}
                        style={{ flex: 1 }}
                        onPress={() =>
                          confirm('Cancel this auction?', 'This cannot be undone.', () => cancel.mutate(), 'Cancel auction', {
                            destructive: true,
                            cancelLabel: 'Keep',
                          })
                        }
                      />
                    </View>
                  </>
                ) : (
                  <View style={styles.dangerRow}>
                    <Text tone="textSecondary" style={{ flex: 1, minWidth: 200 }}>
                      Stop this auction early. Bidders are notified and no winner is chosen.
                    </Text>
                    <Button title="Cancel auction…" variant="danger" onPress={() => setCancelling(true)} style={{ minWidth: 160 }} />
                  </View>
                )}
              </SectionBody>
            </Section>
          ) : null}
        </View>

        <Section title="Bids" count={bids.total} style={wide ? styles.column : undefined}>
          {bids.items.length === 0 ? <EmptyRow text="No bids yet." /> : null}
          {bids.items.map((b, i) => (
            <ListRow
              key={b.id}
              leading={<Avatar name={b.user.name} size={32} />}
              title={
                <View style={styles.bidTitle}>
                  <Text variant="label" style={{ fontSize: 14, flexShrink: 1 }} numberOfLines={1}>
                    {b.user.name}
                  </Text>
                  {b.amount === a.currentHighestBid ? <Badge label="Highest" tone="success" /> : null}
                  {b.user.status === 'BLOCKED' ? <UserStatusBadge status={b.user.status} /> : null}
                </View>
              }
              subtitle={formatDateTime(b.createdAt)}
              trailing={
                <Text variant="label" style={{ fontVariant: ['tabular-nums'], fontSize: 14 }}>
                  {formatMoney(b.amount)}
                </Text>
              }
              onPress={() => router.push(`/admin/user/${b.user.id}`)}
              last={i === bids.items.length - 1 && !bids.hasNextPage}
            />
          ))}
          {bids.hasNextPage ? (
            <View style={{ padding: Spacing.sm }}>
              <Button title="Show more bids" variant="ghost" onPress={bids.loadMore} loading={bids.isFetchingNextPage} />
            </View>
          ) : null}
        </Section>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: Spacing.xl, gap: Spacing.lg, width: '100%', maxWidth: 1040, alignSelf: 'center' },
  hero: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.lg, padding: Spacing.lg },
  heroImage: { width: 96, height: 96, borderRadius: Radius.md },
  badges: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
  stat: { flexBasis: 200, flexGrow: 1 },
  columns: { gap: Spacing.lg },
  column: { flex: 1, minWidth: 0 },
  winner: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  actions: { flexDirection: 'row', gap: Spacing.md },
  dangerRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.md },
  bidTitle: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
});
