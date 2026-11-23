import Ionicons from '@expo/vector-icons/Ionicons';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { NetworkError } from '@/api/client';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { errorMessage } from '@/lib/errors';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

function StateIcon({ name, tone = 'neutral' }: { name: IconName; tone?: 'neutral' | 'danger' }) {
  const c = useTheme();
  return (
    <View style={[styles.icon, { backgroundColor: tone === 'danger' ? c.dangerBg : c.surfaceMuted }]}>
      <Ionicons name={name} size={28} color={tone === 'danger' ? c.danger : c.textSecondary} />
    </View>
  );
}

export function LoadingView() {
  const c = useTheme();
  return (
    <View style={styles.center}>
      <ActivityIndicator color={c.primary} size="large" />
    </View>
  );
}

export function ErrorView({ error, onRetry }: { error: unknown; onRetry?: () => void }) {
  const offline = error instanceof NetworkError;
  return (
    <View style={styles.center}>
      <StateIcon name={offline ? 'cloud-offline-outline' : 'alert-circle-outline'} tone="danger" />
      <Text variant="heading">{offline ? "Can't connect" : 'Something went wrong'}</Text>
      <Text tone="textSecondary" style={styles.text}>
        {errorMessage(error)}
      </Text>
      {onRetry ? <Button title="Try again" variant="secondary" onPress={onRetry} style={{ minWidth: 160 }} /> : null}
    </View>
  );
}

export function EmptyView({
  title,
  message,
  action,
  icon = 'file-tray-outline',
}: {
  title: string;
  message?: string;
  action?: React.ReactNode;
  icon?: IconName;
}) {
  return (
    <View style={styles.center}>
      <StateIcon name={icon} />
      <Text variant="heading">{title}</Text>
      {message ? (
        <Text tone="textSecondary" style={styles.text}>
          {message}
        </Text>
      ) : null}
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: Spacing.xl, gap: Spacing.md, minHeight: 280 },
  text: { textAlign: 'center', maxWidth: 360 },
  icon: { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', marginBottom: Spacing.xs },
});
