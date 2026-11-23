import { Image } from 'expo-image';
import { router, Stack } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { adminApi } from '@/api/endpoints';
import { qk } from '@/api/keys';
import { usePagedList } from '@/api/paging';
import type { AdminProduct, ProductStatus } from '@/api/types';
import { adminListContent, ListRow, Toolbar } from '@/components/admin/ui';
import { PagedList } from '@/components/list';
import { AuctionStatusBadge, ProductStatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ChipGroup } from '@/components/ui/chips';
import { SearchField } from '@/components/ui/search-field';
import { EmptyView } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { useDebounced } from '@/hooks/use-debounced';
import { useTheme } from '@/hooks/use-theme';
import { formatMoney } from '@/lib/money';

const STATUS: { value: ProductStatus; label: string }[] = [
  { value: 'DRAFT', label: 'Drafts' },
  { value: 'PUBLISHED', label: 'Published' },
  { value: 'ARCHIVED', label: 'Archived' },
];

export default function AdminProducts() {
  const c = useTheme();
  const [status, setStatus] = useState<ProductStatus>();
  const [search, setSearch] = useState('');
  const term = useDebounced(search.trim());
  const filter = { status, search: term || undefined };
  const list = usePagedList<AdminProduct>(qk.admin.products(filter), (p) => adminApi.products(filter, p));

  return (
    <View style={{ flex: 1 }}>
      <Stack.Screen options={{ title: 'Products' }} />
      <Toolbar>
        <View style={styles.searchRow}>
          <SearchField placeholder="Search products" value={search} onChangeText={setSearch} style={{ flex: 1 }} />
          <Button title="+ New product" size="sm" onPress={() => router.push('/admin/product/new')} style={{ minHeight: 44 }} />
        </View>
        <ChipGroup options={STATUS} value={status} onChange={setStatus} allowNone />
      </Toolbar>
      <PagedList
        query={list}
        keyExtractor={(p) => p.id}
        contentContainerStyle={adminListContent}
        ItemSeparatorComponent={() => <View style={{ height: Spacing.sm }} />}
        ListHeaderComponent={
          list.total ? (
            <Text variant="caption" tone="textSecondary" style={styles.count}>
              {list.total} {list.total === 1 ? 'product' : 'products'}
            </Text>
          ) : undefined
        }
        renderItem={({ item }) => (
          <Card style={{ padding: 0, overflow: 'hidden' }}>
            <ListRow
              last
              onPress={() => router.push(`/admin/product/${item.id}`)}
              leading={<Image source={item.images[0]?.imageUrl} style={[styles.thumb, { backgroundColor: c.surfaceMuted }]} contentFit="cover" />}
              title={item.name}
              subtitle={`${item.category.name} · Starts at ${formatMoney(item.startingPrice)}`}
              trailing={
                <View style={styles.badges}>
                  <ProductStatusBadge status={item.status} />
                  {item.auction ? <AuctionStatusBadge status={item.auction.status} /> : null}
                </View>
              }
            />
          </Card>
        )}
        empty={
          <EmptyView
            icon="cube-outline"
            title="No products"
            message={term || status ? 'Nothing matches these filters.' : 'Create your first product to start an auction.'}
            action={<Button title="Create product" onPress={() => router.push('/admin/product/new')} />}
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.lg },
  thumb: { width: 52, height: 52, borderRadius: Radius.md },
  badges: { alignItems: 'flex-end', gap: 4 },
  count: { marginBottom: Spacing.sm, fontWeight: '600' },
});
