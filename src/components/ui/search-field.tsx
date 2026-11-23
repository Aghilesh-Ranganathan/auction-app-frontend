import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Search input with a leading magnifier and a clear (×) button. */
export function SearchField({ value, onChangeText, style, ...rest }: TextInputProps & { value: string; onChangeText: (v: string) => void }) {
  const c = useTheme();
  return (
    <View style={[styles.wrap, { backgroundColor: c.surfaceMuted, borderColor: c.border }, style]}>
      <Ionicons name="search" size={18} color={c.textSecondary} />
      <TextInput
        placeholderTextColor={c.textSecondary}
        value={value}
        onChangeText={onChangeText}
        returnKeyType="search"
        autoCorrect={false}
        style={[styles.input, { color: c.text }]}
        {...rest}
      />
      {value ? (
        <Pressable onPress={() => onChangeText('')} hitSlop={8} accessibilityLabel="Clear search">
          <Ionicons name="close-circle" size={18} color={c.textSecondary} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    height: 44,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
  },
  // `outlineStyle` removes the browser focus ring on web; the container already shows the field.
  input: { flex: 1, fontSize: 15, height: '100%', outlineStyle: 'none' } as object,
});
