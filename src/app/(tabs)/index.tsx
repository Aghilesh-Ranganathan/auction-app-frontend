import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';

import { browseApi, type AuctionFilters } from '@/api/endpoints';
import { qk } from '@/api/keys';
import { usePagedList } from '@/api/paging';
import { CONDITIONS, type Auction, type Condition, type SortBy } from '@/api/types';
import { AuctionCard } from '@/components/auction-card';
import { PagedList } from '@/components/list';
import { Chip } from '@/components/ui/chips';
import { Segmented } from '@/components/ui/segmented';
import { EmptyView } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useDebounced } from '@/hooks/use-debounced';
import { useTheme } from '@/hooks/use-theme';
import { CONDITION_LABEL } from '@/lib/labels';

type StatusFilter = NonNullable<AuctionFilters['status']>;

const STATUS: { value: StatusFilter; label: string }[] = [
  { value: 'ACTIVE', label: 'Live' },
  { value: 'SCHEDULED', label: 'Upcoming' },
  { value: 'COMPLETED', label: 'Sold' },
];
const SORT: { value: SortBy; label: string }[] = [
  { value: 'endingSoon', label: 'Ending soon' },
  { value: 'newest', label: 'Newest' },
  { value: 'highestBid', label: 'Highest bid' },
];

export default function AuctionsScreen() {
  const c = useTheme();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>('ACTIVE');
  const [sortBy, setSortBy] = useState<SortBy>('endingSoon');
  const [conditions, setConditions] = useState<Condition[]>([]);
  const term = useDebounced(search.trim());

  const filters: AuctionFilters = { search: term || undefined, status, sortBy, condition: conditions };
  const list = usePagedList<Auction>(qk.auctions(filters), (page) => browseApi.auctions(filters, page));

  const toggleCondition = (v: Condition) =>
    setConditions((cur) => (cur.includes(v) ? cur.filter((x) => x !== v) : [...cur, v]));

  return (
    <View style={{ flex: 1 }}>
      <View style={[styles.toolbar, { borderColor: c.border, backgroundColor: c.surface }]}>
        <View style={styles.inner}>
          <View style={[styles.search, { backgroundColor: c.surfaceMuted, borderColor: c.border }]}>
            <Ionicons name="search" size={18} color={c.textSecondary} />
            <TextInput
              placeholder="Search auctions"
              placeholderTextColor={c.textSecondary}
              value={search}
              onChangeText={setSearch}
              returnKeyType="search"
              autoCorrect={false}
              style={[styles.searchInput, { color: c.text }]}
            />
            {search ? (
              <Pressable onPress={() => setSearch('')} hitSlop={8} accessibilityLabel="Clear search">
                <Ionicons name="close-circle" size={18} color={c.textSecondary} />
              </Pressable>
            ) : null}
          </View>

          <Segmented options={STATUS} value={status} onChange={setStatus} />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={styles.chips}>
          <Text variant="caption" tone="textSecondary" style={styles.groupLabel}>
            Sort
          </Text>
          {SORT.map((o) => (
            <Chip key={o.value} label={o.label} selected={sortBy === o.value} onPress={() => setSortBy(o.value)} />
          ))}
          <View style={[styles.sep, { backgroundColor: c.border }]} />
          <Text variant="caption" tone="textSecondary" style={styles.groupLabel}>
            Condition
          </Text>
          {CONDITIONS.map((cond) => (
            <Chip key={cond} label={CONDITION_LABEL[cond]} selected={conditions.includes(cond)} onPress={() => toggleCondition(cond)} />
          ))}
        </ScrollView>
      </View>
      <PagedList
        query={list}
        keyExtractor={(a) => a.id}
        renderItem={({ item }) => <AuctionCard auction={item} />}
        empty={<EmptyView icon="search-outline" title="No auctions found" message="Try a different search or adjust your filters." />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  toolbar: { paddingTop: Spacing.md, paddingBottom: Spacing.sm, gap: Spacing.md, borderBottomWidth: StyleSheet.hairlineWidth },
  inner: { gap: Spacing.md, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginHorizontal: Spacing.lg,
    paddingHorizontal: Spacing.md,
    height: 44,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  searchInput: { flex: 1, fontSize: 15, height: '100%', outlineStyle: 'none' } as object,
  chips: { gap: Spacing.sm, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.xs, alignItems: 'center', flexGrow: 1, justifyContent: 'center' },
  groupLabel: { fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.6, fontSize: 11 },
  sep: { width: 1, height: 20, marginHorizontal: Spacing.xs },
});
