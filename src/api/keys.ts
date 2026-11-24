import type { AuctionFilters, MyAuctionsKind } from '@/api/endpoints';

/** Query keys in one place so mutations invalidate the right caches. */
export const qk = {
  categories: ['categories'] as const,
  conditions: ['conditions'] as const,
  category: (slug: string, sortBy: string) => ['category', slug, sortBy] as const,
  auctions: (f: AuctionFilters) => ['auctions', f] as const,
  auction: (id: string) => ['auction', id] as const,
  auctionBids: (id: string) => ['auction', id, 'bids'] as const,
  me: {
    all: ['me'] as const,
    bids: ['me', 'bids'] as const,
    auctions: (kind: MyAuctionsKind) => ['me', 'auctions', kind] as const,
    notifications: ['me', 'notifications'] as const,
    unreadCount: ['me', 'notifications', 'unread-count'] as const,
  },
  admin: {
    all: ['admin'] as const,
    dashboard: ['admin', 'dashboard'] as const,
    categories: ['admin', 'categories'] as const,
    conditions: ['admin', 'conditions'] as const,
    products: (q: object) => ['admin', 'products', q] as const,
    product: (id: string) => ['admin', 'product', id] as const,
    auctions: (q: object) => ['admin', 'auctions', q] as const,
    auction: (id: string) => ['admin', 'auction', id] as const,
    auctionBids: (id: string) => ['admin', 'auction', id, 'bids'] as const,
    auctionResult: (id: string) => ['admin', 'auction', id, 'result'] as const,
    users: (q: object) => ['admin', 'users', q] as const,
    user: (id: string) => ['admin', 'user', id] as const,
  },
};
