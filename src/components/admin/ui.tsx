import Ionicons from '@expo/vector-icons/Ionicons';
import { Pressable, StyleSheet, useWindowDimensions, View, type ViewStyle } from 'react-native';

import { Card } from '@/components/ui/card';
import { Text } from '@/components/ui/text';
import { Radius, Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];
export type Tone = 'primary' | 'success' | 'warning' | 'danger' | 'info' | 'neutral';

/** Admin pages use a wider column than the shopper app. */
export const AdminMaxWidth = 1040;
/** Width at which the admin console switches to the sidebar layout. */
export const WIDE_BREAKPOINT = 1024;
export const useIsWide = () => useWindowDimensions().width >= WIDE_BREAKPOINT;

export const adminListContent: ViewStyle = {
  padding: Spacing.lg,
  width: '100%',
  maxWidth: AdminMaxWidth,
  alignSelf: 'center',
  flexGrow: 1,
};

export function useToneColors(tone: Tone) {
  const c = useTheme();
  if (tone === 'neutral') return { fg: c.textSecondary, bg: c.surfaceMuted };
  if (tone === 'primary') return { fg: c.primary, bg: c.primarySoft };
  return { fg: c[tone as ThemeColor], bg: c[`${tone}Bg` as ThemeColor] };
}

/** Round tinted icon used in stat cards and list rows. */
export function IconBadge({ icon, tone = 'primary', size = 40 }: { icon: IconName; tone?: Tone; size?: number }) {
  const { fg, bg } = useToneColors(tone);
  return (
    <View style={{ width: size, height: size, borderRadius: Radius.md, backgroundColor: bg, alignItems: 'center', justifyContent: 'center' }}>
      <Ionicons name={icon} size={Math.round(size * 0.5)} color={fg} />
    </View>
  );
}

/** Page title block shown at the top of a screen's content. */
export function PageIntro({ title, subtitle, action }: { title: string; subtitle?: string; action?: React.ReactNode }) {
  return (
    <View style={styles.intro}>
      <View style={{ flex: 1, minWidth: 200, gap: 2 }}>
        <Text variant="title">{title}</Text>
        {subtitle ? <Text tone="textSecondary">{subtitle}</Text> : null}
      </View>
      {action}
    </View>
  );
}

export function StatCard({
  icon,
  label,
  value,
  tone = 'primary',
  onPress,
  style,
}: {
  icon: IconName;
  label: string;
  value: React.ReactNode;
  tone?: Tone;
  onPress?: () => void;
  style?: ViewStyle;
}) {
  const c = useTheme();
  return (
    <Card onPress={onPress} style={[styles.stat, style] as never}>
      <View style={styles.statTop}>
        <IconBadge icon={icon} tone={tone} size={36} />
        {onPress ? <Ionicons name="arrow-forward" size={16} color={c.textSecondary} /> : null}
      </View>
      <Text variant="price" style={{ marginTop: Spacing.sm }}>
        {value}
      </Text>
      <Text variant="caption" tone="textSecondary" style={{ fontWeight: '500' }}>
        {label}
      </Text>
    </Card>
  );
}

/** Card with a title bar; children are usually `ListRow`s. */
export function Section({
  title,
  count,
  action,
  children,
  style,
  tone,
}: {
  title: string;
  count?: number;
  action?: React.ReactNode;
  children: React.ReactNode;
  style?: ViewStyle;
  tone?: 'danger';
}) {
  const c = useTheme();
  return (
    <Card style={[{ padding: 0, gap: 0, overflow: 'hidden' }, tone === 'danger' && { borderColor: c.danger }, style] as never}>
      <View style={[styles.sectionHead, { borderBottomColor: c.border }]}>
        <Text variant="heading" tone={tone === 'danger' ? 'danger' : 'text'} style={{ flex: 1 }}>
          {title}
          {count !== undefined ? (
            <Text variant="heading" tone="textSecondary" style={{ fontWeight: '500' }}>
              {'  '}
              {count}
            </Text>
          ) : null}
        </Text>
        {action}
      </View>
      {children}
    </Card>
  );
}

/** Padded body for free content inside a `Section`. */
export function SectionBody({ children, style }: { children: React.ReactNode; style?: ViewStyle }) {
  return <View style={[styles.sectionBody, style]}>{children}</View>;
}

export function ListRow({
  leading,
  title,
  subtitle,
  trailing,
  onPress,
  last,
}: {
  leading?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  trailing?: React.ReactNode;
  onPress?: () => void;
  last?: boolean;
}) {
  const c = useTheme();
  const content = (
    <>
      {leading}
      <View style={{ flex: 1, gap: 2, minWidth: 0 }}>
        {typeof title === 'string' ? (
          <Text variant="label" style={{ fontSize: 14 }} numberOfLines={1}>
            {title}
          </Text>
        ) : (
          title
        )}
        {typeof subtitle === 'string' ? (
          <Text variant="caption" tone="textSecondary" numberOfLines={1}>
            {subtitle}
          </Text>
        ) : (
          subtitle
        )}
      </View>
      {trailing}
      {onPress ? <Ionicons name="chevron-forward" size={16} color={c.textSecondary} /> : null}
    </>
  );
  const border = !last && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: c.border };
  if (!onPress) return <View style={[styles.row, border]}>{content}</View>;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
        styles.row,
        border,
        (pressed || hovered) && { backgroundColor: c.surfaceMuted },
      ]}>
      {content}
    </Pressable>
  );
}

export function EmptyRow({ text }: { text: string }) {
  return (
    <View style={styles.emptyRow}>
      <Text tone="textSecondary">{text}</Text>
    </View>
  );
}

/** White filter bar under the header (search + chips), aligned to the admin column. */
export function Toolbar({ children }: { children: React.ReactNode }) {
  const c = useTheme();
  return (
    <View style={[styles.toolbar, { backgroundColor: c.surface, borderBottomColor: c.border }]}>
      <View style={styles.toolbarInner}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  intro: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.md },
  stat: { gap: 2, padding: Spacing.lg },
  statTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    minHeight: 52,
  },
  sectionBody: { padding: Spacing.lg, gap: Spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md },
  emptyRow: { paddingHorizontal: Spacing.lg, paddingVertical: Spacing.xl, alignItems: 'center' },
  toolbar: { borderBottomWidth: StyleSheet.hairlineWidth, paddingVertical: Spacing.md },
  toolbarInner: { width: '100%', maxWidth: AdminMaxWidth, alignSelf: 'center', gap: Spacing.md },
});
