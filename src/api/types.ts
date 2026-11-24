// Shapes mirror auction-app-backend/docs/API.md. Money is always a 2-decimal string; times are ISO-8601 UTC.

export type Money = string;
export type Role = 'USER' | 'ADMIN';
export type UserStatus = 'ACTIVE' | 'BLOCKED';
/** Condition code, e.g. "LIKE_NEW". Admins can add conditions, so this is open-ended; labels come from GET /conditions. */
export type Condition = string;
export type AuctionStatus = 'SCHEDULED' | 'ACTIVE' | 'COMPLETED' | 'NO_BIDS' | 'RESERVE_NOT_MET' | 'CANCELLED';
export type ProductStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
export type SortBy = 'endingSoon' | 'newest' | 'highestBid';
export type NotificationType = 'OUTBID' | 'AUCTION_WON' | 'AUCTION_LOST' | 'AUCTION_CANCELLED';


export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface Paged<T> {
  items: T[];
  meta: PageMeta;
}

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: Role;
  status: UserStatus;
  createdAt: string;
}

export interface Tokens {
  accessToken: string;
  refreshToken: string;
}

export interface CategoryRef {
  id: string;
  name: string;
  slug: string;
}

export interface Category extends CategoryRef {
  description: string | null;
  imageUrl: string | null;
}

export interface ProductImage {
  id: string;
  imageUrl: string;
  sortOrder: number;
}

export interface AuctionProduct {
  id: string;
  name: string;
  slug: string;
  description: string;
  condition: Condition;
  category: CategoryRef;
  images: ProductImage[];
}

export interface Auction {
  id: string;
  status: AuctionStatus;
  product: AuctionProduct;
  currency: string;
  startingPrice: Money;
  currentHighestBid: Money | null;
  minimumIncrement: Money;
  minimumNextBid: Money | null;
  bidCount: number;
  startsAt: string;
  endsAt: string;
  hasReserve: boolean;
  reserveMet: boolean | null;
  serverTime: string;
}

export interface AuctionDetail extends Auction {
  highestBidderAlias: string | null;
  isHighestBidder: boolean;
}

export interface MyAuction extends Auction {
  myHighestBid: Money;
  winningAmount?: Money;
  lostReason?: 'OUTBID' | 'RESERVE_NOT_MET';
}

export interface CategoryWithAuctions extends Category {
  auctions: Auction[];
}

export interface PublicBid {
  id: string;
  amount: Money;
  createdAt: string;
  bidder: string;
  isMine: boolean;
}

export interface MyBid {
  id: string;
  amount: Money;
  createdAt: string;
  isHighest: boolean;
  auction: { id: string; status: AuctionStatus; endsAt: string; currentHighestBid: Money | null; productName: string };
}

export interface PlaceBidResult {
  bid: { id: string; auctionId: string; amount: Money; createdAt: string };
  auction: { currentHighestBid: Money; minimumNextBid: Money; endsAt: string };
}

export interface AppNotification {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  data: { auctionId?: string; bidId?: string; reason?: string } | null;
  readAt: string | null;
  createdAt: string;
}

// ---- Admin ----

export interface ConditionOption {
  code: Condition;
  name: string;
  description: string | null;
}

export interface AdminCondition extends ConditionOption {
  id: string;
  sortOrder: number;
  isActive: boolean;
  productCount?: number;
}

export interface AdminCategory extends Category {
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  productCount?: number;
}

export interface AdminProduct {
  id: string;
  name: string;
  slug: string;
  description: string;
  condition: Condition;
  status: ProductStatus;
  category: CategoryRef;
  images: ProductImage[];
  startingPrice: Money;
  minimumIncrement: Money;
  reservePrice: Money | null;
  currency: string;
  auction: { id: string; status: AuctionStatus; startsAt: string; endsAt: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProductInput {
  name: string;
  description: string;
  categoryId: string;
  condition: Condition;
  startingPrice: Money;
  minimumIncrement: Money;
  reservePrice?: Money | null;
}

export interface AdminAuction extends Auction {
  reservePrice: Money | null;
  finalizedAt: string | null;
  cancelReason: string | null;
  cancelledAt: string | null;
  cancelledBy: unknown;
}

export interface AdminBid {
  id: string;
  amount: Money;
  createdAt: string;
  user: { id: string; name: string; email: string; phone: string; status: UserStatus };
}

export interface AuctionResult {
  auctionId: string;
  status: AuctionStatus;
  finalizedAt: string | null;
  winner: { user: { id: string; name: string; email: string; phone: string }; bidId: string; amount: Money } | null;
  highestBid: Money | null;
  reservePrice: Money | null;
  skippedBids: unknown[];
  cancellation: { reason: string; cancelledAt: string } | null;
}

export interface DashboardSummary {
  totalProducts: number;
  totalCategories: number;
  activeAuctions: number;
  completedAuctions: number;
  auctionsWithNoBids: number;
  totalUsers: number;
  recentBids: { id: string; amount: Money; createdAt: string; auctionId: string; user: { id: string; name: string } }[];
  recentWinners: {
    id: string;
    auctionId: string;
    winningAmount: Money;
    createdAt: string;
    user: { id: string; name: string };
  }[];
}

export interface AdminUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  status: UserStatus;
  createdAt: string;
  bidCount: number;
  winCount: number;
}

export interface AdminUserDetail {
  user: Omit<AdminUser, 'bidCount' | 'winCount'>;
  recentBids: { id: string; auctionId: string; amount: Money; createdAt: string }[];
  wins: { id: string; auctionId: string; winningAmount: Money; createdAt: string }[];
}
