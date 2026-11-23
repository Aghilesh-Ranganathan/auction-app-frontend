import { Pressable, ScrollView, StyleSheet } from 'react-native';

import { Text } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export interface ChipOption<T extends string> {
  value: T;
  label: string;
}

/** Horizontal single-select chips. Pass `allowNone` to let the active chip be tapped off. */
export function ChipGroup<T extends string>({
  options,
  value,
  onChange,
  allowNone,
}: {
  options: ChipOption<T>[];
  value: T | undefined;
  onChange: (v: T | undefined) => void;
  allowNone?: boolean;
}) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scroll} contentContainerStyle={styles.row}>
      {options.map((o) => (
        <Chip
          key={o.value}
          label={o.label}
          selected={o.value === value}
          onPress={() => onChange(o.value === value && allowNone ? undefined : o.value)}
        />
      ))}
    </ScrollView>
  );
}

export function Chip({ label, selected, onPress }: { label: string; selected: boolean; onPress: () => void }) {
  const c = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        { backgroundColor: selected ? c.primarySoft : c.surface, borderColor: selected ? c.primary : c.border, opacity: pressed ? 0.8 : 1 },
      ]}>
      <Text variant="label" style={{ color: selected ? c.primary : c.textSecondary }}>
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // A horizontal ScrollView grows to fill spare height on web; keep it (and the chips) to their natural size.
  scroll: { flexGrow: 0, flexShrink: 0 },
  row: { gap: Spacing.sm, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.xs, alignItems: 'center' },
  chip: { paddingHorizontal: Spacing.md, paddingVertical: 6, borderRadius: Radius.pill, borderWidth: 1 },
});
