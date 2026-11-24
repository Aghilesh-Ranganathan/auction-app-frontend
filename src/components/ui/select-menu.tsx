import Ionicons from '@expo/vector-icons/Ionicons';
import { useRef, useState } from 'react';
import { Modal, Pressable, StyleSheet, useWindowDimensions, View, type HostInstance } from 'react-native';

import { Text } from '@/components/ui/text';
import { Radius, Shadow, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const MENU_WIDTH = 220;

type IconName = React.ComponentProps<typeof Ionicons>['name'];

/**
 * Single-select drop-down: a compact button showing the current choice ("Ending soon ▾") that opens a list
 * with a tick on the selected option. `label` is announced to screen readers; `active` highlights the button
 * when a non-default filter is applied.
 */
export function SelectMenu<T extends string>({
  label,
  options,
  value,
  onChange,
  icon,
  active,
}: {
  label: string;
  options: { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  icon?: IconName;
  active?: boolean;
}) {
  const c = useTheme();
  const { width: screenW } = useWindowDimensions();
  const trigger = useRef<HostInstance>(null);
  const [anchor, setAnchor] = useState<{ x: number; y: number } | null>(null);
  const current = options.find((o) => o.value === value)?.label ?? '';

  const open = () =>
    trigger.current?.measureInWindow((x, y, _w, h) => {
      // Keep the menu on screen when the trigger sits near the right edge.
      setAnchor({ x: Math.max(Spacing.sm, Math.min(x, screenW - MENU_WIDTH - Spacing.sm)), y: y + h + 6 });
    });
  const close = () => setAnchor(null);

  return (
    <>
      <Pressable
        ref={trigger}
        accessibilityRole="button"
        accessibilityLabel={`${label}: ${current}. Change`}
        onPress={open}
        style={({ pressed }) => [
          styles.trigger,
          {
            backgroundColor: active ? c.primarySoft : c.surface,
            borderColor: active ? c.primary : c.border,
            opacity: pressed ? 0.8 : 1,
          },
        ]}>
        {icon ? <Ionicons name={icon} size={15} color={active ? c.primary : c.textSecondary} /> : null}
        <Text variant="label" style={{ color: active ? c.primary : c.text }}>
          {current}
        </Text>
        <Ionicons name="chevron-down" size={14} color={active ? c.primary : c.textSecondary} />
      </Pressable>

      <Modal visible={!!anchor} transparent animationType="fade" onRequestClose={close}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Close menu" />
        {anchor ? (
          <View
            accessibilityRole="menu"
            style={[styles.menu, Shadow.popover, { top: anchor.y, left: anchor.x, backgroundColor: c.surface, borderColor: c.border }]}>
            {options.map((o) => {
              const selected = o.value === value;
              return (
                <Pressable
                  key={o.value}
                  accessibilityRole="menuitem"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    close();
                    if (!selected) onChange(o.value);
                  }}
                  style={({ pressed, hovered }: { pressed: boolean; hovered?: boolean }) => [
                    styles.item,
                    (pressed || hovered) && { backgroundColor: c.surfaceMuted },
                  ]}>
                  <Text style={{ flex: 1, color: selected ? c.primary : c.text, fontWeight: selected ? '600' : '400' }}>{o.label}</Text>
                  {selected ? <Ionicons name="checkmark" size={18} color={c.primary} /> : null}
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
    borderRadius: Radius.pill,
    borderWidth: 1,
  },
  menu: {
    position: 'absolute',
    width: MENU_WIDTH,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: Spacing.xs,
    overflow: 'hidden',
  },
  item: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, paddingHorizontal: Spacing.lg, paddingVertical: Spacing.md },
});
