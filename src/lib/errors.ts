import { ApiError, NetworkError } from '@/api/client';

const MESSAGES: Record<string, string> = {
  INVALID_CREDENTIALS: 'Incorrect email or password.',
  USER_BLOCKED: 'This account is blocked. Contact support.',
  EMAIL_TAKEN: 'That email is already registered.',
  PHONE_TAKEN: 'That phone number is already registered.',
  RATE_LIMITED: 'Too many attempts. Please wait a minute and try again.',
  ALREADY_HIGHEST_BIDDER: 'You already hold the highest bid.',
  AUCTION_ENDED: 'This auction has ended.',
  AUCTION_NOT_STARTED: 'This auction has not started yet.',
  AUCTION_CANCELLED: 'This auction was cancelled.',
  ADMIN_CANNOT_BID: 'Admin accounts cannot place bids.',
  REFRESH_TOKEN_REUSED: 'Your session expired. Please sign in again.',
  INVALID_REFRESH_TOKEN: 'Your session expired. Please sign in again.',
  FORBIDDEN: 'You do not have permission to do that.',
  UNSUPPORTED_IMAGE: 'Only JPEG, PNG or WebP images are allowed.',
  UPLOAD_ERROR: 'Upload failed — each image must be under 5 MB.',
  TOO_MANY_IMAGES: 'A product can have at most 8 images.',
  IMAGES_REQUIRED: 'Add at least one image before publishing.',
  LAST_IMAGE: 'A published product must keep at least one image.',
};

export function errorMessage(err: unknown): string {
  if (err instanceof NetworkError) return 'Cannot reach the server. Check your connection and try again.';
  if (err instanceof ApiError) {
    if (err.code === 'VALIDATION_ERROR') {
      const first = Object.entries(err.fieldErrors)[0];
      if (first) return first[0] === '_' ? first[1] : `${first[0]}: ${first[1]}`;
    }
    return MESSAGES[err.code] ?? err.message;
  }
  return err instanceof Error ? err.message : 'Something went wrong.';
}

export const isApiError = (err: unknown, code?: string): err is ApiError =>
  err instanceof ApiError && (code === undefined || err.code === code);
