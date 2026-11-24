import Ionicons from '@expo/vector-icons/Ionicons';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { browseApi, type AuctionFilters } from '@/api/endpoints';
import { qk } from '@/api/keys';
import { usePagedList } from '@/api/paging';
import type { Auction, Condition, SortBy } from '@/api/types';
import { useConditions } from '@/api/hooks';
import { AuctionCard } from '@/components/auction-card';
import { PagedList } from '@/components/list';
import { Segmented } from '@/components/ui/segmented';
import { SelectMenu } from '@/components/ui/select-menu';
import { EmptyView } from '@/components/ui/states';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useDebounced } from '@/hooks/use-debounced';
import { useTheme } from '@/hooks/use-theme';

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
  const [condition, setCondition] = useState<Condition | 'ANY'>('ANY');
  const term = useDebounced(search.trim());
  const conditions = useConditions();
  const conditionOptions: { value: Condition | 'ANY'; label: string }[] = [
    { value: 'ANY', label: 'Any condition' },
    ...(conditions.data ?? []).map((c) => ({ value: c.code, label: c.name })),
  ];

  const filters: AuctionFilters = { search: term || undefined, status, sortBy, condition: condition === 'ANY' ? [] : [condition] };
  const list = usePagedList<Auction>(qk.auctions(filters), (page) => browseApi.auctions(filters, page));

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

          <View style={styles.filters}>
            <SelectMenu label="Sort by" icon="swap-vertical" options={SORT} value={sortBy} onChange={setSortBy} />
            <SelectMenu
              label="Condition"
              icon="options-outline"
              options={conditionOptions}
              value={condition}
              onChange={setCondition}
              active={condition !== 'ANY'}
            />
          </View>
        </View>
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
  filters: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm, paddingHorizontal: Spacing.lg },
});
