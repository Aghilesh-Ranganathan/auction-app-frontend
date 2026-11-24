import { del, get, getPage, patch, post, request } from '@/api/client';
import type {
  AdminAuction,
  AdminBid,
  AdminCategory,
  AdminCondition,
  AdminProduct,
  AdminUser,
  AdminUserDetail,
  AppNotification,
  Auction,
  AuctionDetail,
  AuctionResult,
  AuctionStatus,
  Category,
  ConditionOption,
  CategoryWithAuctions,
  Condition,
  DashboardSummary,
  MyAuction,
  MyBid,
  PageMeta,
  PlaceBidResult,
  ProductInput,
  ProductStatus,
  PublicBid,
  SortBy,
  Tokens,
  User,
  UserStatus,
} from '@/api/types';
import { syncServerTime } from '@/lib/time';

const PAGE_SIZE = 20;

/** Keep the countdown clock in sync with whatever auction data we just received. */
function withClock<T extends { serverTime?: string } | undefined>(x: T): T {
  syncServerTime(x?.serverTime);
  return x;
}

// ---------- Auth ----------
export const authApi = {
  login: async (email: string, password: string) =>
    (await request<{ user: User } & Tokens>('/auth/login', { method: 'POST', body: { email, password }, anonymous: true })).data,
  register: async (body: { name: string; email: string; phone: string; password: string }) =>
    (await request<User>('/auth/register', { method: 'POST', body, anonymous: true })).data,
  me: () => get<User>('/auth/me'),
  logout: (refreshToken: string) => post<null>('/auth/logout', { refreshToken }),
};

// ---------- Browse ----------
export interface AuctionFilters {
  search?: string;
  category?: string;
  status?: Exclude<AuctionStatus, 'CANCELLED'>;
  condition?: Condition[];
  minPrice?: string;
  maxPrice?: string;
  sortBy?: SortBy;
}

export const browseApi = {
  categories: () => get<Category[]>('/categories'),
  conditions: () => get<ConditionOption[]>('/conditions'),

  async category(slug: string, page: number, sortBy: SortBy) {
    const res = await request<CategoryWithAuctions>(`/categories/${encodeURIComponent(slug)}`, {
      query: { page, limit: PAGE_SIZE, sortBy },
    });
    withClock(res.data.auctions[0]);
    return { category: res.data, items: res.data.auctions, meta: res.meta as unknown as PageMeta };
  },

  async auctions(f: AuctionFilters, page: number) {
    const res = await getPage<Auction>('/auctions', {
      ...f,
      condition: f.condition?.length ? f.condition.join(',') : undefined,
      page,
      limit: PAGE_SIZE,
    });
    withClock(res.items[0]);
    return res;
  },

  auction: async (id: string) => withClock(await get<AuctionDetail>(`/auctions/${id}`)),
  auctionBids: (id: string, page: number) => getPage<PublicBid>(`/auctions/${id}/bids`, { page, limit: 10 }),

  placeBid: (auctionId: string, amount: string, idempotencyKey: string) =>
    request<PlaceBidResult>(`/auctions/${auctionId}/bids`, {
      method: 'POST',
      body: { amount },
      headers: { 'Idempotency-Key': idempotencyKey },
    }),
};

// ---------- Me ----------
export type MyAuctionsKind = 'active' | 'won' | 'lost';

export const meApi = {
  updateProfile: (body: { name?: string; phone?: string }) => patch<User>('/users/me', body),
  bids: (page: number) => getPage<MyBid>('/users/me/bids', { page, limit: PAGE_SIZE }),
  async auctions(kind: MyAuctionsKind, page: number) {
    const res = await getPage<MyAuction>(`/users/me/auctions/${kind}`, { page, limit: PAGE_SIZE });
    withClock(res.items[0]);
    return res;
  },
  notifications: (page: number, unread?: boolean) =>
    getPage<AppNotification>('/users/me/notifications', { page, limit: PAGE_SIZE, unread: unread ? 'true' : undefined }),
  markRead: (id: string) => patch<AppNotification>(`/users/me/notifications/${id}/read`),
};

// ---------- Admin ----------
export interface UploadFile {
  uri: string;
  name: string;
  type: string;
  /** Web only: the picker gives a File/Blob we can append directly. */
  file?: Blob;
}

export const adminApi = {
  dashboard: () => get<DashboardSummary>('/admin/dashboard/summary'),

  categories: () => get<AdminCategory[]>('/admin/categories'),
  createCategory: (body: { name: string; description?: string }) => post<AdminCategory>('/admin/categories', body),
  setCategoryActive: (id: string, isActive: boolean) => patch<AdminCategory>(`/admin/categories/${id}/status`, { isActive }),
  conditions: () => get<AdminCondition[]>('/admin/conditions'),
  createCondition: (body: { name: string; description?: string }) => post<AdminCondition>('/admin/conditions', body),
  updateCondition: (id: string, body: { name?: string; description?: string }) => patch<AdminCondition>(`/admin/conditions/${id}`, body),
  setConditionActive: (id: string, isActive: boolean) => patch<AdminCondition>(`/admin/conditions/${id}/status`, { isActive }),

  products: (q: { status?: ProductStatus; search?: string }, page: number) =>
    getPage<AdminProduct>('/admin/products', { ...q, page, limit: PAGE_SIZE }),
  product: (id: string) => get<AdminProduct>(`/admin/products/${id}`),
  createProduct: (body: ProductInput) => post<AdminProduct>('/admin/products', { ...body, currency: 'INR' }),
  updateProduct: (id: string, body: Partial<ProductInput>) => patch<AdminProduct>(`/admin/products/${id}`, body),
  uploadImages(id: string, files: UploadFile[]) {
    const form = new FormData();
    for (const f of files) {
      // React Native's FormData accepts { uri, name, type }; the web needs a real Blob.
      if (f.file) form.append('images', f.file, f.name);
      else form.append('images', { uri: f.uri, name: f.name, type: f.type } as unknown as Blob);
    }
    return post<AdminProduct>(`/admin/products/${id}/images`, form);
  },
  removeImage: (id: string, imageId: string) => del<AdminProduct>(`/admin/products/${id}/images/${imageId}`),
  publish: (id: string, startsAt?: string) => post<AdminAuction>(`/admin/products/${id}/publish`, startsAt ? { startsAt } : {}),
  archive: (id: string) => patch<AdminProduct>(`/admin/products/${id}/archive`),
  deleteDraft: (id: string) => del<null>(`/admin/products/${id}`),

  auctions: (q: { status?: AuctionStatus; search?: string }, page: number) =>
    getPage<AdminAuction>('/admin/auctions', { ...q, page, limit: PAGE_SIZE }),
  auction: async (id: string) => withClock(await get<AdminAuction>(`/admin/auctions/${id}`)),
  auctionBids: (id: string, page: number) => getPage<AdminBid>(`/admin/auctions/${id}/bids`, { page, limit: PAGE_SIZE }),
  auctionResult: (id: string) => get<AuctionResult>(`/admin/auctions/${id}/result`),
  cancelAuction: (id: string, reason: string) => post<AdminAuction>(`/admin/auctions/${id}/cancel`, { reason }),

  users: (q: { status?: UserStatus; search?: string }, page: number) =>
    getPage<AdminUser>('/admin/users', { ...q, page, limit: PAGE_SIZE }),
  user: (id: string) => get<AdminUserDetail>(`/admin/users/${id}`),
  setUserStatus: (id: string, status: UserStatus) => patch<AdminUser>(`/admin/users/${id}/status`, { status }),
};
