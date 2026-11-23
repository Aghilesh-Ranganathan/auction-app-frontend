import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';

import { adminApi, type UploadFile } from '@/api/endpoints';
import { qk } from '@/api/keys';
import type { AdminProduct } from '@/api/types';
import { Section, SectionBody } from '@/components/admin/ui';
import { AuctionStatusBadge, ProductStatusBadge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { ErrorView, LoadingView } from '@/components/ui/states';
import { Text } from '@/components/ui/text';
import { TextField } from '@/components/ui/text-field';
import { Radius, Spacing } from '@/constants/theme';
import { ProductForm } from '@/features/product-form';
import { useTheme } from '@/hooks/use-theme';
import { confirm, notify } from '@/lib/confirm';
import { errorMessage } from '@/lib/errors';
import { formatMoney } from '@/lib/money';

const MAX_IMAGES = 8;

export default function AdminProductScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const q = useQuery({ queryKey: qk.admin.product(id), queryFn: () => adminApi.product(id) });
  if (q.isPending) return <LoadingView />;
  if (q.isError) return <ErrorView error={q.error} onRetry={() => void q.refetch()} />;
  return <ProductEditor key={q.data.updatedAt} product={q.data} />;
}

function ProductEditor({ product: p }: { product: AdminProduct }) {
  const c = useTheme();
  const qc = useQueryClient();
  const refresh = (next?: AdminProduct) => {
    if (next) qc.setQueryData(qk.admin.product(p.id), next);
    void qc.invalidateQueries({ queryKey: qk.admin.all });
  };
  const onError = (e: unknown) => notify('Action failed', errorMessage(e));

  const upload = useMutation({ mutationFn: (files: UploadFile[]) => adminApi.uploadImages(p.id, files), onSuccess: refresh, onError });
  const removeImage = useMutation({ mutationFn: (imageId: string) => adminApi.removeImage(p.id, imageId), onSuccess: refresh, onError });
  const archive = useMutation({ mutationFn: () => adminApi.archive(p.id), onSuccess: refresh, onError });
  const remove = useMutation({
    mutationFn: () => adminApi.deleteDraft(p.id),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: qk.admin.all });
      router.back();
    },
    onError,
  });
  const [startIn, setStartIn] = useState('');
  const publish = useMutation({
    mutationFn: () => {
      const hours = Number(startIn);
      const startsAt = startIn.trim() && hours > 0 ? new Date(Date.now() + hours * 3_600_000).toISOString() : undefined;
      return adminApi.publish(p.id, startsAt);
    },
    onSuccess: (auction) => {
      refresh();
      router.replace(`/admin/auction/${auction.id}`);
    },
    onError,
  });

  async function pickImages() {
    const room = MAX_IMAGES - p.images.length;
    if (room <= 0) return notify('Image limit reached', `A product can have at most ${MAX_IMAGES} images.`);
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: room,
      quality: 0.8,
    });
    if (res.canceled || !res.assets.length) return;
    upload.mutate(
      res.assets.slice(0, room).map((a, i) => ({
        uri: a.uri,
        name: a.fileName ?? `image-${Date.now()}-${i}.jpg`,
        type: a.mimeType ?? 'image/jpeg',
        file: a.file,
      })),
    );
  }

  const isDraft = p.status === 'DRAFT';
  const auctionRunning = p.auction && (p.auction.status === 'ACTIVE' || p.auction.status === 'SCHEDULED');
  const editable = p.status !== 'ARCHIVED';
  const images = [...p.images].sort((a, b) => a.sortOrder - b.sortOrder);

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <Stack.Screen options={{ title: p.name }} />

      <Card style={styles.hero}>
        <Image source={images[0]?.imageUrl} style={[styles.heroImage, { backgroundColor: c.surfaceMuted }]} contentFit="cover" />
        <View style={{ flex: 1, minWidth: 220, gap: Spacing.xs }}>
          <View style={styles.row}>
            <ProductStatusBadge status={p.status} />
            {p.auction ? <AuctionStatusBadge status={p.auction.status} /> : null}
          </View>
          <Text variant="title" numberOfLines={2}>
            {p.name}
          </Text>
          <Text tone="textSecondary">
            {p.category.name} · Starts at {formatMoney(p.startingPrice)}
          </Text>
        </View>
        {p.auction ? (
          <Button title="View auction" variant="secondary" size="sm" onPress={() => router.push(`/admin/auction/${p.auction!.id}`)} />
        ) : null}
      </Card>

      {isDraft ? (
        <Section title="Publish" style={{ borderColor: c.primary }}>
          <SectionBody>
            <Text tone="textSecondary">Creates a 24-hour auction. Price terms are frozen once published.</Text>
            <View style={styles.publishRow}>
              <View style={{ flexGrow: 1, flexBasis: 220 }}>
                <TextField
                  label="Start in (hours, optional)"
                  value={startIn}
                  onChangeText={setStartIn}
                  keyboardType="decimal-pad"
                  hint="Leave empty to start immediately."
                />
              </View>
              <Button
                title="Publish auction"
                loading={publish.isPending}
                disabled={!p.images.length}
                style={{ minWidth: 180, marginTop: 22 }}
                onPress={() => confirm('Publish product?', 'The auction terms cannot be changed afterwards.', () => publish.mutate(), 'Publish')}
              />
            </View>
            {!p.images.length ? (
              <Text variant="caption" tone="warning">
                Add at least one image before publishing.
              </Text>
            ) : null}
          </SectionBody>
        </Section>
      ) : null}

      <Section
        title="Images"
        count={p.images.length}
        action={
          editable ? (
            <Button title="+ Add images" size="sm" variant="ghost" onPress={pickImages} loading={upload.isPending} disabled={p.images.length >= MAX_IMAGES} />
          ) : null
        }>
        <SectionBody>
          {images.length === 0 ? (
            <Pressable onPress={editable ? pickImages : undefined} style={[styles.dropzone, { borderColor: c.border, backgroundColor: c.surfaceMuted }]}>
              <Ionicons name="images-outline" size={28} color={c.textSecondary} />
              <Text tone="textSecondary">No images yet{editable ? ' — click to add' : ''}</Text>
            </Pressable>
          ) : (
            <View style={styles.images}>
              {images.map((img, i) => (
                <View key={img.id}>
                  <Image source={img.imageUrl} style={[styles.image, { backgroundColor: c.surfaceMuted }]} contentFit="cover" />
                  {i === 0 ? (
                    <View style={[styles.cover, { backgroundColor: c.primary }]}>
                      <Text variant="caption" style={{ color: c.primaryText, fontWeight: '700', fontSize: 10 }}>
                        COVER
                      </Text>
                    </View>
                  ) : null}
                  {editable ? (
                    <Pressable
                      accessibilityLabel="Remove image"
                      style={styles.remove}
                      onPress={() =>
                        confirm('Remove image?', 'This image will be deleted from the product.', () => removeImage.mutate(img.id), 'Remove', {
                          destructive: true,
                        })
                      }>
                      <Ionicons name="close" size={14} color="#fff" />
                    </Pressable>
                  ) : null}
                </View>
              ))}
            </View>
          )}
          <Text variant="caption" tone="textSecondary">
            {p.images.length}/{MAX_IMAGES} images · JPEG, PNG or WebP, up to 5 MB each. The first image is the cover.
          </Text>
        </SectionBody>
      </Section>

      <Section title="Product details">
        <SectionBody>
          {editable ? (
            <ProductForm product={p} submitLabel="Save changes" onSubmit={async (body) => refresh(await adminApi.updateProduct(p.id, body))} />
          ) : (
            <Text tone="textSecondary">Archived products cannot be edited.</Text>
          )}
        </SectionBody>
      </Section>

      {isDraft || (p.status === 'PUBLISHED' && !auctionRunning) ? (
        <Section title="Danger zone" tone="danger">
          <SectionBody style={styles.dangerRow}>
            <Text tone="textSecondary" style={{ flex: 1, minWidth: 220 }}>
              {isDraft ? 'Permanently delete this draft and its images.' : 'Hide this product from the catalogue. It can no longer be edited.'}
            </Text>
            {isDraft ? (
              <Button
                title="Delete draft"
                variant="danger"
                loading={remove.isPending}
                style={{ minWidth: 160 }}
                onPress={() => confirm('Delete this draft?', 'This cannot be undone.', () => remove.mutate(), 'Delete', { destructive: true })}
              />
            ) : (
              <Button
                title="Archive product"
                variant="danger"
                loading={archive.isPending}
                style={{ minWidth: 160 }}
                onPress={() => confirm('Archive product?', 'It will be hidden from the catalogue.', () => archive.mutate(), 'Archive', { destructive: true })}
              />
            )}
          </SectionBody>
        </Section>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: Spacing.xl, gap: Spacing.lg, width: '100%', maxWidth: 840, alignSelf: 'center' },
  hero: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.lg, padding: Spacing.lg },
  heroImage: { width: 96, height: 96, borderRadius: Radius.md },
  row: { flexDirection: 'row', gap: Spacing.sm },
  publishRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'flex-start', gap: Spacing.md },
  images: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.md },
  image: { width: 112, height: 112, borderRadius: Radius.md },
  cover: { position: 'absolute', left: 6, bottom: 6, paddingHorizontal: 6, paddingVertical: 2, borderRadius: Radius.sm },
  remove: { position: 'absolute', top: 6, right: 6, backgroundColor: 'rgba(15,23,42,0.7)', borderRadius: 12, padding: 4 },
  dropzone: { alignItems: 'center', justifyContent: 'center', gap: Spacing.sm, paddingVertical: Spacing.xxl, borderRadius: Radius.md, borderWidth: 1, borderStyle: 'dashed' },
  dangerRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: Spacing.md },
});
