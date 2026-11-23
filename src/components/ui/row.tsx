import { StyleSheet, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';

/** "Label ........ value" line used in detail panels. */
export function InfoRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <View style={styles.row}>
      <Text tone="textSecondary">{label}</Text>
      {typeof value === 'string' || typeof value === 'number' ? <Text variant="label">{value}</Text> : value}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.md, minHeight: 24 },
});
