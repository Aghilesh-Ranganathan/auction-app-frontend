import { useQuery } from '@tanstack/react-query';

import { meApi } from '@/api/endpoints';
import { qk } from '@/api/keys';
import { NOTIFICATION_POLL_MS } from '@/lib/config';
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
