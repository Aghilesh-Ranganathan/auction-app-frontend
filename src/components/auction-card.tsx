import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import type { Auction } from '@/api/types';
import { Countdown } from '@/components/countdown';
import { AuctionStatusBadge } from '@/components/ui/badge';
import { Text } from '@/components/ui/text';
import { Radius, Shadow, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatMoney } from '@/lib/money';

export function AuctionCard({ auction, footer, href }: { auction: Auction; footer?: React.ReactNode; href?: string }) {
  const c = useTheme();
  const image = auction.product.images[0]?.imageUrl;
  const hasBids = auction.currentHighestBid !== null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={auction.product.name}
      onPress={() => router.push((href ?? `/auction/${auction.id}`) as never)}
      style={({ pressed }) => [styles.card, Shadow.card, { backgroundColor: c.surface, borderColor: c.border, opacity: pressed ? 0.9 : 1 }]}>
      <Image source={image} style={[styles.image, { backgroundColor: c.surfaceMuted }]} contentFit="cover" transition={150} />
      <View style={styles.body}>
        <View style={styles.top}>
          <Text variant="caption" tone="textSecondary" numberOfLines={1} style={styles.category}>
            {auction.product.category.name}
          </Text>
          <AuctionStatusBadge status={auction.status} />
        </View>
        <Text variant="label" numberOfLines={2} style={{ fontSize: 15 }}>
          {auction.product.name}
        </Text>
        <View style={styles.price}>
          <Text variant="caption" tone="textSecondary">
            {hasBids ? `Current bid · ${auction.bidCount} bid${auction.bidCount === 1 ? '' : 's'}` : 'Starting price'}
          </Text>
          <Text variant="price" style={{ fontSize: 20, lineHeight: 26 }}>
            {formatMoney(auction.currentHighestBid ?? auction.startingPrice, auction.currency)}
          </Text>
        </View>
        <Countdown status={auction.status} startsAt={auction.startsAt} endsAt={auction.endsAt} />
        {footer}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', borderRadius: Radius.lg, borderWidth: StyleSheet.hairlineWidth, overflow: 'hidden' },
  image: { width: 132, minHeight: 148 },
  body: { flex: 1, padding: Spacing.md, paddingLeft: Spacing.lg, gap: 6 },
  category: { flex: 1, textTransform: 'uppercase', letterSpacing: 0.6, fontWeight: '600', fontSize: 11 },
  price: { marginTop: 2 },
  top: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
});
