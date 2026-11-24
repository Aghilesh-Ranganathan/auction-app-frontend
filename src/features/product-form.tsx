import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';

import { ApiError } from '@/api/client';
import { adminApi } from '@/api/endpoints';
import { qk } from '@/api/keys';
import type { AdminProduct, Condition, ProductInput } from '@/api/types';
import { Button } from '@/components/ui/button';
import { ChipGroup } from '@/components/ui/chips';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { Spacing } from '@/constants/theme';
import { errorMessage } from '@/lib/errors';
import { toMoneyString, toPaise } from '@/lib/money';

type Values = {
  name: string;
  description: string;
  categoryId: string;
  condition: Condition | undefined;
  startingPrice: string;
  minimumIncrement: string;
  reservePrice: string;
};

const fromProduct = (p?: AdminProduct): Values => ({
  name: p?.name ?? '',
  description: p?.description ?? '',
  categoryId: p?.category.id ?? '',
  condition: p?.condition,
  startingPrice: p?.startingPrice ?? '',
  minimumIncrement: p?.minimumIncrement ?? '',
  reservePrice: p?.reservePrice ?? '',
});

/**
 * Create/edit form. After publishing, the backend freezes everything except the description,
 * so locked fields are read-only and only changed fields are sent.
 */
export function ProductForm({
  product,
  submitLabel,
  onSubmit,
}: {
  product?: AdminProduct;
  submitLabel: string;
  onSubmit: (body: Partial<ProductInput>) => Promise<unknown>;
}) {
  const locked = !!product && product.status !== 'DRAFT';
  const categories = useQuery({ queryKey: qk.admin.categories, queryFn: adminApi.categories });
  const conditions = useQuery({ queryKey: qk.admin.conditions, queryFn: adminApi.conditions });
  const [v, setV] = useState<Values>(() => fromProduct(product));
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const set = (k: keyof Values) => (t: string) => setV((cur) => ({ ...cur, [k]: t }));

  function build(): Partial<ProductInput> | null {
    const e: Record<string, string> = {};
    const start = toMoneyString(v.startingPrice);
    const inc = toMoneyString(v.minimumIncrement);
    const reserve = v.reservePrice.trim() ? toMoneyString(v.reservePrice) : null;
    if (v.name.trim().length < 3) e.name = 'At least 3 characters.';
    if (!v.description.trim()) e.description = 'Required.';
    if (!v.categoryId) e.categoryId = 'Pick a category.';
    if (!v.condition) e.condition = 'Pick a condition.';
    if (!start) e.startingPrice = 'Enter a positive amount.';
    if (!inc) e.minimumIncrement = 'Enter a positive amount.';
    if (v.reservePrice.trim() && !reserve) e.reservePrice = 'Enter a positive amount or leave empty.';
    if (start && reserve && toPaise(reserve) < toPaise(start)) e.reservePrice = 'Must be at least the starting price.';
    setErrors(e);
    if (Object.keys(e).length) return null;

    const full: ProductInput = {
      name: v.name.trim(),
      description: v.description.trim(),
      categoryId: v.categoryId,
      condition: v.condition!,
      startingPrice: start!,
      minimumIncrement: inc!,
      reservePrice: reserve,
    };
    if (!product) {
      if (!full.reservePrice) delete full.reservePrice;
      return full;
    }
    if (locked) return full.description !== product.description ? { description: full.description } : {};
    const before = fromProduct(product);
    const diff: Partial<ProductInput> = {};
    (Object.keys(full) as (keyof ProductInput)[]).forEach((k) => {
      const prev = k === 'reservePrice' ? before.reservePrice || null : before[k as keyof Values];
      if (full[k] !== prev) (diff as Record<string, unknown>)[k] = full[k];
    });
    return diff;
  }

  async function submit() {
    const body = build();
    if (!body) return;
    if (product && !Object.keys(body).length) return setFormError('No changes to save.');
    setBusy(true);
    setFormError(undefined);
    try {
      await onSubmit(body);
    } catch (e) {
      if (e instanceof ApiError && e.code === 'VALIDATION_ERROR') setErrors(e.fieldErrors);
      setFormError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  }

  const conditionOptions = (conditions.data ?? [])
    .filter((c) => c.isActive || c.code === v.condition)
    .map((c) => ({ value: c.code, label: c.name }));

  const categoryOptions = (categories.data ?? [])
    .filter((c) => c.isActive || c.id === v.categoryId)
    .map((c) => ({ value: c.id, label: c.name }));

  return (
    <View style={{ gap: Spacing.lg }}>
      {locked ? <Text tone="warning">Published: only the description can be changed.</Text> : null}
      <TextField label="Name" value={v.name} onChangeText={set('name')} error={errors.name} editable={!locked} />
      <TextField label="Description" value={v.description} onChangeText={set('description')} error={errors.description} multiline />
      <View style={{ gap: Spacing.xs, marginHorizontal: -Spacing.lg }}>
        <Text variant="label" style={{ marginHorizontal: Spacing.lg }}>Category</Text>
        <ChipGroup options={categoryOptions} value={v.categoryId || undefined} onChange={(id) => !locked && id && set('categoryId')(id)} />
        {errors.categoryId ? <Text variant="caption" tone="danger" style={{ marginHorizontal: Spacing.lg }}>{errors.categoryId}</Text> : null}
      </View>
      <View style={{ gap: Spacing.xs, marginHorizontal: -Spacing.lg }}>
        <Text variant="label" style={{ marginHorizontal: Spacing.lg }}>Condition</Text>
        <ChipGroup
          options={conditionOptions}
          value={v.condition}
          onChange={(c) => !locked && c && setV((cur) => ({ ...cur, condition: c }))}
        />
        {errors.condition ? <Text variant="caption" tone="danger" style={{ marginHorizontal: Spacing.lg }}>{errors.condition}</Text> : null}
      </View>
      <TextField label="Starting price (₹)" value={v.startingPrice} onChangeText={set('startingPrice')} keyboardType="decimal-pad" error={errors.startingPrice} editable={!locked} />
      <TextField label="Minimum increment (₹)" value={v.minimumIncrement} onChangeText={set('minimumIncrement')} keyboardType="decimal-pad" error={errors.minimumIncrement} editable={!locked} />
      <TextField
        label="Reserve price (₹, optional)"
        value={v.reservePrice}
        onChangeText={set('reservePrice')}
        keyboardType="decimal-pad"
        error={errors.reservePrice}
        editable={!locked}
        hint="Hidden from bidders. If bidding ends below it, there is no winner."
      />
      {formError ? <Text tone="danger">{formError}</Text> : null}
      <Button title={submitLabel} onPress={submit} loading={busy} />
    </View>
  );
}
