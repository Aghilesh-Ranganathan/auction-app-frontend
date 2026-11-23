import { Image } from 'expo-image';
import { useState } from 'react';
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';

import type { ProductImage } from '@/api/types';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export function ImageCarousel({ images }: { images: ProductImage[] }) {
  const c = useTheme();
  const width = Math.min(useWindowDimensions().width, MaxContentWidth);
  const height = Math.round((width * 3) / 4);
  const [index, setIndex] = useState(0);
  const sorted = [...images].sort((a, b) => a.sortOrder - b.sortOrder);

  if (!sorted.length) return <View style={{ width, height, backgroundColor: c.surfaceMuted }} />;
  return (
    <View>
      <ScrollView
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}>
        {sorted.map((img) => (
          <Image key={img.id} source={img.imageUrl} style={{ width, height, backgroundColor: c.surfaceMuted }} contentFit="cover" transition={150} />
        ))}
      </ScrollView>
      {sorted.length > 1 ? (
        <View style={styles.dots}>
          {sorted.map((img, i) => (
            <View key={img.id} style={[styles.dot, { backgroundColor: i === index ? '#fff' : 'rgba(255,255,255,0.5)' }]} />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  dots: { position: 'absolute', bottom: Spacing.md, alignSelf: 'center', flexDirection: 'row', gap: 6 },
  dot: { width: 7, height: 7, borderRadius: 4 },
});
