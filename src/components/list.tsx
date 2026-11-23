import { ActivityIndicator, FlatList, RefreshControl, StyleSheet, View, type FlatListProps } from 'react-native';

import { ErrorView, LoadingView } from '@/components/ui/states';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/**
 * FlatList wired to `usePagedList`: loading / error / empty states, pull-to-refresh, infinite scroll.
 */
export function PagedList<T>({
  query,
  empty,
  ...rest
}: Omit<FlatListProps<T>, 'data'> & {
  query: {
    items: T[];
    isPending: boolean;
    isError: boolean;
    error: unknown;
    isRefetching: boolean;
    isFetchingNextPage: boolean;
    refetch: () => Promise<unknown>;
    loadMore: () => void;
  };
  empty: React.ReactElement;
}) {
  const c = useTheme();
  if (query.isPending) return <LoadingView />;
  if (query.isError && query.items.length === 0) return <ErrorView error={query.error} onRetry={() => void query.refetch()} />;
  return (
    <FlatList
      data={query.items}
      contentContainerStyle={styles.content}
      ItemSeparatorComponent={() => <View style={{ height: Spacing.md }} />}
      onEndReached={query.loadMore}
      onEndReachedThreshold={0.4}
      refreshControl={<RefreshControl refreshing={query.isRefetching && !query.isFetchingNextPage} onRefresh={() => void query.refetch()} tintColor={c.primary} />}
      ListEmptyComponent={empty}
      ListFooterComponent={query.isFetchingNextPage ? <ActivityIndicator style={{ margin: Spacing.lg }} color={c.primary} /> : undefined}
      keyboardShouldPersistTaps="handled"
      {...rest}
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.lg, gap: 0, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', flexGrow: 1 },
});
