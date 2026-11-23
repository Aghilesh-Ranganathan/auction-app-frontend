import { useInfiniteQuery, type QueryKey } from '@tanstack/react-query';

import type { PageMeta } from '@/api/types';

/** Infinite list over the backend's `?page=` pagination. Returns flat `items` plus FlatList helpers. */
export function usePagedList<T>(
  queryKey: QueryKey,
  fetchPage: (page: number) => Promise<{ items: T[]; meta: PageMeta }>,
  options: { enabled?: boolean; refetchInterval?: number | false } = {},
) {
  const q = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => fetchPage(pageParam),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.meta.page < last.meta.totalPages ? last.meta.page + 1 : undefined),
    ...options,
  });
  const items = q.data?.pages.flatMap((p) => p.items) ?? [];
  return {
    ...q,
    items,
    total: q.data?.pages[0]?.meta.total ?? 0,
    loadMore: () => {
      if (q.hasNextPage && !q.isFetchingNextPage) void q.fetchNextPage();
    },
  };
}
