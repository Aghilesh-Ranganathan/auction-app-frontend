import { useQuery } from '@tanstack/react-query';
import { Link, Stack, useIsFocused, useLocalSearchParams } from 'expo-router';
import { RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { browseApi } from '@/api/endpoints';
import { useConditionLabel } from '@/api/hooks';
import { qk } from '@/api/keys';
import { usePagedList } from '@/api/paging';
import type { AuctionDetail, PublicBid } from '@/api/types';
import { Countdown } from '@/components/countdown';
import { ImageCarousel } from '@/components/image-carousel';
import { AuctionStatusBadge, Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { InfoRow } from '@/components/ui/row';
import { ErrorView, LoadingView } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { BidPanel } from '@/features/bid-panel';
import { useTheme } from '@/hooks/use-theme';
import { AUCTION_POLL_MS } from '@/lib/config';
import { formatMoney } from '@/lib/money';
import { timeAgo, useCountdown } from '@/lib/time';

const isLive = (a?: AuctionDetail) => a?.status === 'ACTIVE' || a?.status === 'SCHEDULED';

export default function AuctionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const c = useTheme();
  const focused = useIsFocused();
  const conditionLabel = useConditionLabel();

  const q = useQuery({
    queryKey: qk.auction(id),
    queryFn: () => browseApi.auction(id),
    // Poll only while this screen is visible and the auction can still change (no websockets yet).
    refetchInterval: (query) => (focused && isLive(query.state.data) ? AUCTION_POLL_MS : false),
  });
  const bids = usePagedList<PublicBid>(qk.auctionBids(id), (p) => browseApi.auctionBids(id, p), {
    refetchInterval: focused && isLive(q.data) ? AUCTION_POLL_MS : false,
  });

  if (q.isPending) return <LoadingView />;
  if (q.isError) return <ErrorView error={q.error} onRetry={() => void q.refetch()} />;
  const a = q.data;

  return (
    <>
      <Stack.Screen options={{ title: a.product.name }} />
      <ScrollView
        contentContainerStyle={styles.page}
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl refreshing={q.isRefetching && !q.isFetching} onRefresh={() => { void q.refetch(); void bids.refetch(); }} tintColor={c.primary} />}>
        <ImageCarousel images={a.product.images} />
        <View style={styles.body}>
          <View style={styles.row}>
            <Link href={{ pathname: '/category/[slug]', params: { slug: a.product.category.slug, name: a.product.category.name } }}>
              <Text variant="label" tone="primary">
                {a.product.category.name}
              </Text>
            </Link>
            <AuctionStatusBadge status={a.status} />
          </View>
          <Text variant="title">{a.product.name}</Text>

          <PriceCard a={a} />
          {a.status === 'ACTIVE' ? <ActiveBidArea a={a} /> : null}

          <Card>
            <Text variant="heading">Details</Text>
            <InfoRow label="Condition" value={conditionLabel(a.product.condition)} />
            <InfoRow label="Starting price" value={formatMoney(a.startingPrice, a.currency)} />
            <InfoRow label="Bid increment" value={formatMoney(a.minimumIncrement, a.currency)} />
            <Text style={{ marginTop: Spacing.sm }}>{a.product.description}</Text>
          </Card>

          <Card>
            <Text variant="heading">Bid history {bids.total ? `(${bids.total})` : ''}</Text>
            {bids.items.length === 0 ? <Text tone="textSecondary">No bids yet. Be the first!</Text> : null}
            {bids.items.map((b, i) => (
              <View key={b.id} style={[styles.bid, { borderTopColor: c.border }, i === 0 && { borderTopWidth: 0 }]}>
                <View style={{ flex: 1 }}>
                  <Text variant="label">
                    {b.bidder}
                    {b.isMine ? ' (you)' : ''}
                  </Text>
                  <Text variant="caption" tone="textSecondary">
                    {timeAgo(b.createdAt)}
                  </Text>
                </View>
                <Text variant="label" tone={i === 0 ? 'success' : 'text'}>
                  {formatMoney(b.amount, a.currency)}
                </Text>
              </View>
            ))}
            {bids.hasNextPage ? <Button title="Show more" variant="ghost" loading={bids.isFetchingNextPage} onPress={bids.loadMore} /> : null}
          </Card>
        </View>
      </ScrollView>
    </>
  );
}

function PriceCard({ a }: { a: AuctionDetail }) {
  const ended = !isLive(a);
  return (
    <Card>
      <Text variant="caption" tone="textSecondary">
        {a.currentHighestBid ? (ended ? 'Final bid' : 'Current bid') : 'Starting price'}
      </Text>
      <Text variant="price">{formatMoney(a.currentHighestBid ?? a.startingPrice, a.currency)}</Text>
      <View style={styles.row}>
        <Text tone="textSecondary">
          {a.bidCount} bid{a.bidCount === 1 ? '' : 's'}
          {a.highestBidderAlias ? ` · leading: ${a.highestBidderAlias}` : ''}
        </Text>
        <Countdown status={a.status} startsAt={a.startsAt} endsAt={a.endsAt} variant="label" />
      </View>
      {a.hasReserve ? (
        <Badge tone={a.reserveMet ? 'success' : 'warning'} label={a.reserveMet ? 'Reserve met' : 'Reserve not met yet'} />
      ) : null}
      <Outcome a={a} />
    </Card>
  );
}

function Outcome({ a }: { a: AuctionDetail }) {
  switch (a.status) {
    case 'COMPLETED':
      return a.isHighestBidder ? (
        <Text variant="label" tone="success">🎉 You won this auction!</Text>
      ) : (
        <Text tone="textSecondary">Sold to {a.highestBidderAlias ?? 'the highest bidder'}.</Text>
      );
    case 'NO_BIDS':
      return <Text tone="textSecondary">This auction ended without any bids.</Text>;
    case 'RESERVE_NOT_MET':
      return <Text tone="textSecondary">Bidding ended below the reserve price, so the item was not sold.</Text>;
    case 'CANCELLED':
      return <Text tone="danger">This auction was cancelled by the seller.</Text>;
    case 'SCHEDULED':
      return <Text tone="textSecondary">Bidding opens when the countdown ends.</Text>;
    default:
      return null;
  }
}

/** Hide the form once the clock runs out; the server would reject the bid anyway. */
function ActiveBidArea({ a }: { a: AuctionDetail }) {
  const left = useCountdown(a.endsAt);
  if (left <= 0)
    return (
      <Card>
        <Text tone="textSecondary">Bidding has closed. The result will appear in a minute.</Text>
      </Card>
    );
  return <BidPanel auction={a} />;
}

const styles = StyleSheet.create({
  page: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', paddingBottom: Spacing.xxl },
  body: { padding: Spacing.lg, gap: Spacing.lg },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.md },
  bid: { flexDirection: 'row', alignItems: 'center', paddingVertical: Spacing.sm, borderTopWidth: StyleSheet.hairlineWidth },
});
