import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { adminApi } from '@/api/endpoints';
import { qk } from '@/api/keys';
import { usePagedList } from '@/api/paging';
import type { AdminAuction, AuctionStatus } from '@/api/types';
import { adminListContent, Toolbar } from '@/components/admin/ui';
import { AuctionCard } from '@/components/auction-card';
import { PagedList } from '@/components/list';
import { ChipGroup } from '@/components/ui/chips';
import { SearchField } from '@/components/ui/search-field';
import { EmptyView } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { useDebounced } from '@/hooks/use-debounced';

const STATUS: { value: AuctionStatus; label: string }[] = [
  { value: 'ACTIVE', label: 'Live' },
  { value: 'SCHEDULED', label: 'Scheduled' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'NO_BIDS', label: 'No bids' },
  { value: 'RESERVE_NOT_MET', label: 'Reserve not met' },
  { value: 'CANCELLED', label: 'Cancelled' },
];

export default function AdminAuctions() {
  const [status, setStatus] = useState<AuctionStatus>();
  const [search, setSearch] = useState('');
  const term = useDebounced(search.trim());
  const filter = { status, search: term || undefined };
  const list = usePagedList<AdminAuction>(qk.admin.auctions(filter), (p) => adminApi.auctions(filter, p));

  return (
    <View style={{ flex: 1 }}>
      <Toolbar>
        <SearchField placeholder="Search by product name" value={search} onChangeText={setSearch} style={{ marginHorizontal: Spacing.lg }} />
        <ChipGroup options={STATUS} value={status} onChange={setStatus} allowNone />
      </Toolbar>
      <PagedList
        query={list}
        keyExtractor={(a) => a.id}
        contentContainerStyle={[adminListContent, { maxWidth: 760 }]}
        ListHeaderComponent={
          list.total ? (
            <Text variant="caption" tone="textSecondary" style={styles.count}>
              {list.total} {list.total === 1 ? 'auction' : 'auctions'}
            </Text>
          ) : undefined
        }
        renderItem={({ item }) => <AuctionCard auction={item} href={`/admin/auction/${item.id}`} />}
        empty={<EmptyView icon="hammer-outline" title="No auctions" message={term || status ? 'Nothing matches these filters.' : 'Publish a product to start an auction.'} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({ count: { marginBottom: Spacing.sm, fontWeight: '600' } });
