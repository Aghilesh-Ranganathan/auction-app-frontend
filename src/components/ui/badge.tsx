import { StyleSheet, View } from 'react-native';

import type { AuctionStatus, ProductStatus, UserStatus } from '@/api/types';
import { Text } from '@/components/ui/text';
import { Radius, Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type Tone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export function Badge({ label, tone = 'neutral' }: { label: string; tone?: Tone }) {
  const c = useTheme();
  const bg = tone === 'neutral' ? c.surfaceMuted : c[`${tone}Bg` as ThemeColor];
  const fg: ThemeColor = tone === 'neutral' ? 'textSecondary' : tone;
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      <Text variant="caption" tone={fg} style={styles.label}>
        {label}
      </Text>
    </View>
  );
}

const AUCTION: Record<AuctionStatus, [string, Tone]> = {
  SCHEDULED: ['Upcoming', 'info'],
  ACTIVE: ['Live', 'success'],
  COMPLETED: ['Sold', 'neutral'],
  NO_BIDS: ['No bids', 'neutral'],
  RESERVE_NOT_MET: ['Reserve not met', 'warning'],
  CANCELLED: ['Cancelled', 'danger'],
};

export const AuctionStatusBadge = ({ status }: { status: AuctionStatus }) => (
  <Badge label={AUCTION[status][0]} tone={AUCTION[status][1]} />
);

const PRODUCT: Record<ProductStatus, Tone> = { DRAFT: 'warning', PUBLISHED: 'success', ARCHIVED: 'neutral' };
export const ProductStatusBadge = ({ status }: { status: ProductStatus }) => <Badge label={status} tone={PRODUCT[status]} />;

export const UserStatusBadge = ({ status }: { status: UserStatus }) => (
  <Badge label={status} tone={status === 'ACTIVE' ? 'success' : 'danger'} />
);

const styles = StyleSheet.create({
  badge: { alignSelf: 'flex-start', paddingHorizontal: Spacing.sm, paddingVertical: 2, borderRadius: Radius.pill },
  label: { fontWeight: '600' },
});
