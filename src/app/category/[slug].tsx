import { Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { browseApi } from '@/api/endpoints';
import { qk } from '@/api/keys';
import { usePagedList } from '@/api/paging';
import type { Auction, SortBy } from '@/api/types';
import { AuctionCard } from '@/components/auction-card';
import { PagedList } from '@/components/list';
import { Chip } from '@/components/ui/chips';
import { EmptyView } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const SORT: { value: SortBy; label: string }[] = [
  { value: 'endingSoon', label: 'Ending soon' },
  { value: 'newest', label: 'Newest' },
  { value: 'highestBid', label: 'Highest bid' },
];

export default function CategoryScreen() {
  const c = useTheme();
  const { slug, name } = useLocalSearchParams<{ slug: string; name?: string }>();
  const [sortBy, setSortBy] = useState<SortBy>('endingSoon');
  const [title, setTitle] = useState(name ?? '');
  const list = usePagedList<Auction>(qk.category(slug, sortBy), async (page) => {
    const res = await browseApi.category(slug, page, sortBy);
    setTitle(res.category.name);
    return res;
  });

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title }} />
      <View style={[styles.toolbar, { backgroundColor: c.surface, borderColor: c.border }]}>
        <View style={styles.row}>
          <Text variant="caption" tone="textSecondary" style={styles.label}>
            Sort
          </Text>
          {SORT.map((o) => (
            <Chip key={o.value} label={o.label} selected={sortBy === o.value} onPress={() => setSortBy(o.value)} />
          ))}
          {list.total > 0 ? (
            <Text variant="caption" tone="textSecondary" style={styles.count}>
              {list.total} live {list.total === 1 ? 'auction' : 'auctions'}
            </Text>
          ) : null}
        </View>
      </View>
      <PagedList
        query={list}
        keyExtractor={(a) => a.id}
        renderItem={({ item }) => <AuctionCard auction={item} />}
        empty={<EmptyView icon="pricetags-outline" title="No live auctions" message="Nothing is up for auction in this category right now." />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  toolbar: { borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: Spacing.md },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  label: { fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.6, fontSize: 11 },
  count: { marginLeft: 'auto' },
});
