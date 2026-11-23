import { Text as RNText, type TextProps } from 'react-native';

import type { ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const variants = {
  title: { fontSize: 24, fontWeight: '700', lineHeight: 30, letterSpacing: -0.3 },
  heading: { fontSize: 17, fontWeight: '600', lineHeight: 22, letterSpacing: -0.1 },
  body: { fontSize: 15, lineHeight: 21 },
  label: { fontSize: 13, fontWeight: '600', lineHeight: 18 },
  caption: { fontSize: 12, lineHeight: 16 },
  price: { fontSize: 22, fontWeight: '700', lineHeight: 28, fontVariant: ['tabular-nums'] },
} as const;

export type TextVariant = keyof typeof variants;

export function Text({
  variant = 'body',
  tone = 'text',
  style,
  ...rest
}: TextProps & { variant?: TextVariant; tone?: ThemeColor }) {
  const c = useTheme();
  return <RNText style={[variants[variant], { color: c[tone] }, style]} {...rest} />;
}
