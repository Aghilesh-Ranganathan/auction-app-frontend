import { Pressable, StyleSheet, View, type ViewProps } from 'react-native';

import { Radius, Shadow, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function Card({ style, onPress, ...rest }: ViewProps & { onPress?: () => void }) {
  const c = useTheme();
  const base = [styles.card, Shadow.card, { backgroundColor: c.surface, borderColor: c.border }, style];
  if (!onPress) return <View style={base} {...rest} />;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [base, pressed && { opacity: 0.85 }]}>
      <View {...rest} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: Radius.lg, borderWidth: StyleSheet.hairlineWidth, padding: Spacing.lg, gap: Spacing.sm },
});
