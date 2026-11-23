import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';

import { Text } from '@/components/ui/text';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function TextField({ label, error, hint, style, ...rest }: TextInputProps & { label?: string; error?: string; hint?: string }) {
    const c = useTheme();
    return (
      <View style={styles.wrap}>
        {label ? <Text variant="label">{label}</Text> : null}
        <TextInput
          placeholderTextColor={c.textSecondary}
          style={[
            styles.input,
            { color: c.text, backgroundColor: c.surface, borderColor: error ? c.danger : c.border },
            rest.multiline && styles.multiline,
            style,
          ]}
          {...rest}
        />
        {error ? (
          <Text variant="caption" tone="danger">
            {error}
          </Text>
        ) : hint ? (
          <Text variant="caption" tone="textSecondary">
            {hint}
          </Text>
        ) : null}
      </View>
    );
}

const styles = StyleSheet.create({
  wrap: { gap: Spacing.xs },
  input: { minHeight: 48, borderWidth: 1, borderRadius: Radius.md, paddingHorizontal: Spacing.md, fontSize: 16 },
  multiline: { minHeight: 110, paddingTop: Spacing.md, textAlignVertical: 'top' },
});
