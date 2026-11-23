import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { adminApi } from '@/api/endpoints';
import { qk } from '@/api/keys';
import { usePagedList } from '@/api/paging';
import type { AdminUser, UserStatus } from '@/api/types';
import { adminListContent, ListRow, Toolbar } from '@/components/admin/ui';
import { PagedList } from '@/components/list';
import { Avatar } from '@/components/ui/avatar';
import { UserStatusBadge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { ChipGroup } from '@/components/ui/chips';
import { SearchField } from '@/components/ui/search-field';
import { EmptyView } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { useDebounced } from '@/hooks/use-debounced';

const STATUS: { value: UserStatus; label: string }[] = [
  { value: 'ACTIVE', label: 'Active' },
  { value: 'BLOCKED', label: 'Blocked' },
];

export default function AdminUsers() {
  const [status, setStatus] = useState<UserStatus>();
  const [search, setSearch] = useState('');
  const term = useDebounced(search.trim());
  const filter = { status, search: term || undefined };
  const list = usePagedList<AdminUser>(qk.admin.users(filter), (p) => adminApi.users(filter, p));

  return (
    <View style={{ flex: 1 }}>
      <Toolbar>
        <SearchField
          placeholder="Search by name or email"
          value={search}
          onChangeText={setSearch}
          autoCapitalize="none"
          style={{ marginHorizontal: Spacing.lg }}
        />
        <ChipGroup options={STATUS} value={status} onChange={setStatus} allowNone />
      </Toolbar>
      <PagedList
        query={list}
        keyExtractor={(u) => u.id}
        contentContainerStyle={adminListContent}
        ItemSeparatorComponent={() => <View style={{ height: Spacing.sm }} />}
        ListHeaderComponent={
          list.total ? (
            <Text variant="caption" tone="textSecondary" style={styles.count}>
              {list.total} {list.total === 1 ? 'user' : 'users'}
            </Text>
          ) : undefined
        }
        renderItem={({ item }) => (
          <Card style={{ padding: 0, overflow: 'hidden' }}>
            <ListRow
              last
              onPress={() => router.push(`/admin/user/${item.id}`)}
              leading={<Avatar name={item.name} size={40} />}
              title={item.name}
              subtitle={item.email}
              trailing={
                <View style={styles.trailing}>
                  <UserStatusBadge status={item.status} />
                  <Text variant="caption" tone="textSecondary" style={{ fontVariant: ['tabular-nums'] }}>
                    {item.bidCount} bids · {item.winCount} wins
                  </Text>
                </View>
              }
            />
          </Card>
        )}
        empty={<EmptyView icon="people-outline" title="No users found" message="Try a different name, email or status." />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  trailing: { alignItems: 'flex-end', gap: 4 },
  count: { marginBottom: Spacing.sm, fontWeight: '600' },
});
