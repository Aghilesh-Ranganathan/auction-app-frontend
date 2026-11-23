import Ionicons from '@expo/vector-icons/Ionicons';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { FlatList, RefreshControl, StyleSheet, View } from 'react-native';

import { browseApi } from '@/api/endpoints';
import { qk } from '@/api/keys';
import { Card } from '@/components/ui/card';
import { EmptyView, ErrorView, LoadingView } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export default function CategoriesScreen() {
  const c = useTheme();
  const q = useQuery({ queryKey: qk.categories, queryFn: browseApi.categories, staleTime: 5 * 60_000 });

  if (q.isPending) return <LoadingView />;
  if (q.isError) return <ErrorView error={q.error} onRetry={() => void q.refetch()} />;

  return (
    <FlatList
      data={q.data}
      keyExtractor={(x) => x.id}
      contentContainerStyle={styles.content}
      ItemSeparatorComponent={() => <View style={{ height: Spacing.md }} />}
      refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} tintColor={c.primary} />}
      ListEmptyComponent={<EmptyView title="No categories yet" />}
      renderItem={({ item }) => (
        <Card onPress={() => router.push({ pathname: '/category/[slug]', params: { slug: item.slug, name: item.name } })}>
          <View style={styles.row}>
            <View style={{ flex: 1, gap: 2 }}>
              <Text variant="heading">{item.name}</Text>
              {item.description ? (
                <Text tone="textSecondary" numberOfLines={2}>
                  {item.description}
                </Text>
              ) : null}
            </View>
            <Ionicons name="chevron-forward" size={20} color={c.textSecondary} />
          </View>
        </Card>
      )}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.lg, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
});
