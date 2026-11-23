import { router, useIsFocused } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { meApi, type MyAuctionsKind } from '@/api/endpoints';
import { qk } from '@/api/keys';
import { usePagedList } from '@/api/paging';
import type { MyAuction, MyBid } from '@/api/types';
import { AuctionCard } from '@/components/auction-card';
import { PagedList } from '@/components/list';
import { SignInPrompt } from '@/components/sign-in-prompt';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Segmented } from '@/components/ui/segmented';
import { EmptyView } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { formatMoney } from '@/lib/money';
import { timeAgo } from '@/lib/time';
import { useRefetchOnFocus } from '@/hooks/use-refetch-on-focus';
import { useAuth } from '@/store/auth';

type Tab = MyAuctionsKind | 'bids';

const TABS: { value: Tab; label: string }[] = [
  { value: 'active', label: 'Active' },
  { value: 'won', label: 'Won' },
  { value: 'lost', label: 'Lost' },
  { value: 'bids', label: 'All bids' },
];

const EMPTY: Record<Tab, string> = {
  active: 'Auctions you bid on that are still running show up here.',
  won: 'Auctions you win show up here.',
  lost: 'Finished auctions you did not win show up here.',
  bids: 'Every bid you place shows up here.',
};

export default function ActivityScreen() {
  const signedIn = useAuth((s) => s.status === 'signedIn');
  const [tab, setTab] = useState<Tab>('active');
  if (!signedIn) return <SignInPrompt message="Track the auctions you are bidding on, and the ones you won." />;
  return (
    <View style={{ flex: 1, paddingTop: Spacing.md }}>
      <Segmented options={TABS} value={tab} onChange={setTab} />
      {tab === 'bids' ? <BidsList /> : <MyAuctionsList key={tab} kind={tab} />}
    </View>
  );
}

function MyAuctionsList({ kind }: { kind: MyAuctionsKind }) {
  // Poll only while this screen is visible; the tab stays mounted in the background after the first visit.
  const focused = useIsFocused();
  const list = usePagedList<MyAuction>(qk.me.auctions(kind), (p) => meApi.auctions(kind, p), {
    refetchInterval: focused && kind === 'active' ? 15_000 : false,
  });
  useRefetchOnFocus(list.refetch);
  return (
    <PagedList
      query={list}
      keyExtractor={(a) => a.id}
      renderItem={({ item }) => <AuctionCard auction={item} footer={<MyStanding a={item} kind={kind} />} />}
      empty={
        <EmptyView
          title="Nothing here yet"
          message={EMPTY[kind]}
          action={kind === 'active' ? <Button title="Browse auctions" variant="secondary" onPress={() => router.navigate('/')} /> : undefined}
        />
      }
    />
  );
}

function MyStanding({ a, kind }: { a: MyAuction; kind: MyAuctionsKind }) {
  if (kind === 'won') return <Badge tone="success" label={`Won at ${formatMoney(a.winningAmount ?? a.myHighestBid)}`} />;
  if (kind === 'lost')
    return <Badge tone="neutral" label={a.lostReason === 'RESERVE_NOT_MET' ? 'Reserve not met' : `Outbid · your bid ${formatMoney(a.myHighestBid)}`} />;
  const winning = a.currentHighestBid === a.myHighestBid;
  return winning ? (
    <Badge tone="success" label="You're winning" />
  ) : (
    <Badge tone="danger" label={`Outbid · your bid ${formatMoney(a.myHighestBid)}`} />
  );
}

function BidsList() {
  const list = usePagedList<MyBid>(qk.me.bids, meApi.bids);
  return (
    <PagedList
      query={list}
      keyExtractor={(b) => b.id}
      renderItem={({ item }) => (
        <Card onPress={() => router.push(`/auction/${item.auction.id}`)}>
          <View style={styles.row}>
            <Text variant="label" style={{ flex: 1 }} numberOfLines={1}>
              {item.auction.productName}
            </Text>
            <Text variant="heading">{formatMoney(item.amount)}</Text>
          </View>
          <View style={styles.row}>
            <Text variant="caption" tone="textSecondary">
              {timeAgo(item.createdAt)}
            </Text>
            {item.isHighest ? <Badge tone="success" label="Highest" /> : <Badge label={item.auction.status === 'ACTIVE' ? 'Outbid' : item.auction.status.replace(/_/g, ' ').toLowerCase()} />}
          </View>
        </Card>
      )}
      empty={<EmptyView title="No bids yet" message={EMPTY.bids} />}
    />
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.md },
});
