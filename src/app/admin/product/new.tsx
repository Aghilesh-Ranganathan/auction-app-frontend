import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';

import { adminApi } from '@/api/endpoints';
import { qk } from '@/api/keys';
import type { ProductInput } from '@/api/types';
import { Section, SectionBody } from '@/components/admin/ui';
import { Text } from '@/components/ui/text';
import { Spacing } from '@/constants/theme';
import { ProductForm } from '@/features/product-form';
import { useTheme } from '@/hooks/use-theme';

const STEPS = ['Create the draft', 'Add images', 'Publish to start a 24-hour auction'];

export default function NewProduct() {
  const c = useTheme();
  const qc = useQueryClient();
  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <View style={styles.steps}>
        {STEPS.map((s, i) => (
          <View key={s} style={styles.step}>
            <View style={[styles.dot, { backgroundColor: i === 0 ? c.primary : c.surfaceMuted }]}>
              <Text variant="caption" style={{ fontWeight: '700', color: i === 0 ? c.primaryText : c.textSecondary }}>
                {i + 1}
              </Text>
            </View>
            <Text variant="caption" tone={i === 0 ? 'text' : 'textSecondary'} style={{ fontWeight: i === 0 ? '700' : '500' }}>
              {s}
            </Text>
          </View>
        ))}
      </View>
      <Section title="Product details">
        <SectionBody>
          <ProductForm
            submitLabel="Create draft"
            onSubmit={async (body) => {
              const p = await adminApi.createProduct(body as ProductInput);
              void qc.invalidateQueries({ queryKey: qk.admin.all });
              router.replace(`/admin/product/${p.id}`);
            }}
          />
        </SectionBody>
      </Section>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: Spacing.xl, gap: Spacing.lg, width: '100%', maxWidth: 840, alignSelf: 'center' },
  steps: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.lg },
  step: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  dot: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
});
