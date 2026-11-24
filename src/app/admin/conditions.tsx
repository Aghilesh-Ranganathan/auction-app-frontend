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

export default function AdminConditions() {
  const c = useTheme();
  const qc = useQueryClient();
  const q = useQuery({ queryKey: qk.admin.conditions, queryFn: adminApi.conditions });
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const invalidate = () => {
    void qc.invalidateQueries({ queryKey: qk.admin.conditions });
    void qc.invalidateQueries({ queryKey: qk.conditions });
  };
  const create = useMutation({
    mutationFn: () => adminApi.createCondition({ name: name.trim(), description: description.trim() || undefined }),
    onSuccess: () => {
      setName('');
      setDescription('');
      invalidate();
    },
  });
  const toggle = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => adminApi.setConditionActive(id, isActive),
    onSuccess: invalidate,
    onError: (e) => notify('Could not update condition', errorMessage(e)),
  });

  if (q.isPending) return <LoadingView />;
  if (q.isError) return <ErrorView error={q.error} onRetry={() => void q.refetch()} />;
  const visible = q.data.filter((x) => x.isActive).length;

  return (
    <ScrollView
      contentContainerStyle={styles.page}
      keyboardShouldPersistTaps="handled"
      refreshControl={<RefreshControl refreshing={q.isRefetching} onRefresh={() => void q.refetch()} tintColor={c.primary} />}>
      <Section title="Add a condition">
        <SectionBody>
          <View style={styles.formRow}>
            <View style={styles.field}>
              <TextField label="Name" placeholder="e.g. Refurbished" value={name} onChangeText={setName} />
            </View>
            <View style={[styles.field, { flexGrow: 2 }]}>
              <TextField
                label="Description (optional)"
                placeholder="What this condition means for buyers"
                value={description}
                onChangeText={setDescription}
              />
            </View>
          </View>
          {create.error ? <Text tone="danger">{errorMessage(create.error)}</Text> : null}
          <Button
            title="Add condition"
            loading={create.isPending}
            disabled={name.trim().length < 2}
            onPress={() => create.mutate()}
            style={{ alignSelf: 'flex-end', minWidth: 160 }}
          />
        </SectionBody>
      </Section>

      <Section
        title="All conditions"
        count={q.data.length}
        action={
          <Text variant="caption" tone="textSecondary">
            {visible} visible · {q.data.length - visible} hidden
          </Text>
        }>
        {q.data.length === 0 ? <EmptyRow text="No conditions yet." /> : null}
        {q.data.map((cond, i) => {
          const count = cond.productCount ?? 0;
          return (
            <ListRow
              key={cond.id}
              last={i === q.data.length - 1}
              leading={<IconBadge icon="ribbon-outline" tone={cond.isActive ? 'primary' : 'neutral'} size={36} />}
              title={cond.name}
              subtitle={`${count} ${count === 1 ? 'product' : 'products'}${cond.description ? ` · ${cond.description}` : ''}`}
              trailing={
                <View style={styles.trailing}>
                  <Badge label={cond.isActive ? 'Visible' : 'Hidden'} tone={cond.isActive ? 'success' : 'neutral'} />
                  <Switch
                    accessibilityLabel={`Allow ${cond.name} for products`}
                    value={cond.isActive}
                    disabled={toggle.isPending}
                    onValueChange={(isActive) => toggle.mutate({ id: cond.id, isActive })}
                    trackColor={{ true: c.primary, false: c.border }}
                    thumbColor="#fff"
                  />
                </View>
              }
            />
          );
        })}
      </Section>

      <Text variant="caption" tone="textSecondary" style={{ textAlign: 'center' }}>
        Hidden conditions can’t be chosen for new products and disappear from the shopper filter. Products that already use
        them keep their condition.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: Spacing.xl, gap: Spacing.lg, width: '100%', maxWidth: 840, alignSelf: 'center' },
  formRow: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
  field: { flexGrow: 1, flexBasis: 220 },
  trailing: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
});
