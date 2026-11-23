import Ionicons from '@expo/vector-icons/Ionicons';
import { Modal, Pressable, StyleSheet, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { Radius, Shadow, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useDialog } from '@/lib/confirm';

/** Renders the dialog requested through `confirm()` / `notify()`. Mount once near the app root. */
export function DialogHost() {
  const c = useTheme();
  const dialog = useDialog((s) => s.dialog);
  const close = useDialog((s) => s.close);

  const accept = () => {
    const run = dialog?.onConfirm;
    close();
    run?.();
  };

  const isNotice = dialog?.cancelLabel === null;
  const tone = dialog?.destructive ? 'danger' : isNotice ? 'info' : 'primary';
  const iconName = dialog?.destructive ? 'alert-circle-outline' : isNotice ? 'information-circle-outline' : 'help-circle-outline';
  const iconBg = tone === 'danger' ? c.dangerBg : tone === 'info' ? c.infoBg : c.primarySoft;
  const iconFg = tone === 'danger' ? c.danger : tone === 'info' ? c.info : c.primary;

  return (
    <Modal visible={!!dialog} transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
      <View style={styles.root}>
        {/* Backdrop: tap outside to dismiss */}
        <Pressable style={[StyleSheet.absoluteFill, styles.backdrop]} onPress={close} accessibilityLabel="Close dialog" />
        {dialog ? (
          <View
            accessibilityRole="alert"
            accessibilityViewIsModal
            style={[styles.card, Shadow.popover, { backgroundColor: c.surface, borderColor: c.border }]}>
            <View style={[styles.icon, { backgroundColor: iconBg }]}>
              <Ionicons name={iconName} size={26} color={iconFg} />
            </View>
            <Text variant="heading" style={styles.center}>
              {dialog.title}
            </Text>
            {dialog.message ? (
              <Text tone="textSecondary" style={[styles.center, { lineHeight: 21 }]}>
                {dialog.message}
              </Text>
            ) : null}
            <View style={styles.actions}>
              {dialog.cancelLabel !== null ? (
                <Button title={dialog.cancelLabel} variant="secondary" onPress={close} style={styles.action} />
              ) : null}
              <Button
                title={dialog.confirmLabel}
                variant={dialog.destructive ? 'danger' : 'primary'}
                onPress={accept}
                style={styles.action}
              />
            </View>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.lg },
  backdrop: { backgroundColor: 'rgba(15, 23, 42, 0.55)' },
  card: {
    width: '100%',
    maxWidth: 400,
    borderRadius: Radius.lg + 4,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.xl,
    gap: Spacing.sm,
    alignItems: 'center',
  },
  icon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.xs },
  center: { textAlign: 'center' },
  actions: { flexDirection: 'row', gap: Spacing.md, alignSelf: 'stretch', marginTop: Spacing.md },
  action: { flex: 1 },
});
