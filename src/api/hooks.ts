import { useQuery } from '@tanstack/react-query';

import { browseApi, meApi } from '@/api/endpoints';
import { qk } from '@/api/keys';
import type { Condition } from '@/api/types';
import { NOTIFICATION_POLL_MS } from '@/lib/config';
import { CONDITION_LABEL } from '@/lib/labels';
import { useAuth } from '@/store/auth';

/** Unread notification count for the tab badge (polled; there is no push channel yet). */
export function useUnreadCount() {
  const signedIn = useAuth((s) => s.status === 'signedIn');
  const q = useQuery({
    queryKey: qk.me.unreadCount,
    queryFn: async () => (await meApi.notifications(1, true)).meta.total,
    enabled: signedIn,
    refetchInterval: NOTIFICATION_POLL_MS,
  });
  return signedIn ? (q.data ?? 0) : 0;
}

/** Active product conditions, managed by admins (cached for 5 minutes). */
export function useConditions() {
  return useQuery({ queryKey: qk.conditions, queryFn: browseApi.conditions, staleTime: 5 * 60_000 });
}

/** Display name for a condition code; falls back to built-in labels, then the code itself (e.g. a hidden condition). */
export function useConditionLabel() {
  const { data } = useConditions();
  return (code: Condition) => data?.find((c) => c.code === code)?.name ?? CONDITION_LABEL[code] ?? code;
}
