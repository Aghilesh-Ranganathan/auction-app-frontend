import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Switch, View } from 'react-native';

import { adminApi } from '@/api/endpoints';
import { qk } from '@/api/keys';
import { EmptyRow, IconBadge, ListRow, Section, SectionBody } from '@/components/admin/ui';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ErrorView, LoadingView } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { notify } from '@/lib/confirm';
import { errorMessage } from '@/lib/errors';

export default function AdminCategories() {
  const c = useTheme();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: qk.admin.categories, queryFn: adminApi.categories });
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: qk.admin.categories });
    void qc.invalidateQueries({ queryKey: qk.categories });
  };
  const create = useMutation({
    mutationFn: () => adminApi.createCategory({ name: name.trim(), description: description.trim() || undefined }),
    onSuccess: () => {
      setName('');
      setDescription('');
      invalidate();
    },
  });
  const toggle = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => adminApi.setCategoryActive(id, isActive),
    onSuccess: invalidate,
    onError: (e) => notify('Could not update category', errorMessage(e)),
  });

  if (q.isPending) return <LoadingView />;
  if (q.isError) return <ErrorView error={q.error} onRetry={() => void q.refetch()} />;
  const visible = q.data.filter((x) => x.isActive).length;

  return (
    <ScrollView
      contentContainerStyle={styles.page}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} tintColor={c.primary} />}>
      <Section title="Add a category">
        <SectionBody>
          <View style={styles.formRow}>
            <View style={styles.field}>
              <TextField label="Name" placeholder="e.g. Watches" value={name} onChangeText={setName} />
            </View>
            <View style={[styles.field, { flexGrow: 2 }]}>
              <TextField label="Description (optional)" placeholder="Shown to shoppers on the category page" value={description} onChangeText={setDescription} />
            </View>
          </View>
          {create.error ? <Text tone="danger">{errorMessage(create.error)}</Text> : null}
          <Button
            title="Add category"
            loading={create.isPending}
            disabled={name.trim().length < 2}
            onPress={() => create.mutate()}
            style={{ alignSelf: 'flex-end', minWidth: 160 }}
          />
        </SectionBody>
      </Section>

      <Section
        title="All categories"
        count={q.data.length}
        action={
          <Text variant="caption" tone="textSecondary">
            {visible} visible · {q.data.length - visible} hidden
          </Text>
        }>
        {q.data.length === 0 ? <EmptyRow text="No categories yet." /> : null}
        {q.data.map((cat, i) => (
          <ListRow
            key={cat.id}
            last={i === q.data.length - 1}
            leading={<IconBadge icon="pricetag-outline" tone={cat.isActive ? 'primary' : 'neutral'} size={36} />}
            title={cat.name}
            subtitle={`${cat.productCount ?? 0} ${(cat.productCount ?? 0) === 1 ? 'product' : 'products'}${cat.description ? ` · ${cat.description}` : ''}`}
            trailing={
              <View style={styles.trailing}>
                <Badge label={cat.isActive ? 'Visible' : 'Hidden'} tone={cat.isActive ? 'success' : 'neutral'} />
                <Switch
                  accessibilityLabel={`Show ${cat.name} to shoppers`}
                  value={cat.isActive}
                  disabled={toggle.isPending}
                  onValueChange={(isActive) => toggle.mutate({ id: cat.id, isActive })}
                  trackColor={{ true: c.primary, false: c.border }}
                  thumbColor="#fff"
                />
              </View>
            }
          />
        ))}
      </Section>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: Spacing.xl, gap: Spacing.lg, width: '100%', maxWidth: 840, alignSelf: 'center' },
  formRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
  field: { flexGrow: 1, flexBasis: 220 },
  trailing: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
});
