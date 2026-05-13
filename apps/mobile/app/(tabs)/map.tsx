import { useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  LIMA_CENTER,
  PRODUCTS,
  formatSoles,
  getProduct,
} from '@cuanto/shared';
import { type PublicPricePoint, getMapPoints } from '@cuanto/supabase';
import { supabase } from '../../src/lib/supabase';
import { colors, radius, spacing, text } from '../../src/lib/theme';

const DEFAULT_PRODUCT = 'pollo_entero_kg';

export default function MapScreen() {
  const [productSlug, setProductSlug] = useState<string>(DEFAULT_PRODUCT);
  const [points, setPoints] = useState<PublicPricePoint[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      const { data } = await getMapPoints(supabase, { productSlug, limit: 500 });
      if (!cancelled) {
        setPoints(data ?? []);
        setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [productSlug]);

  const product = getProduct(productSlug);
  const prices = points.map((p) => p.price_soles).sort((a, b) => a - b);
  const median: number | null =
    prices.length > 0 ? (prices[Math.floor(prices.length / 2)] ?? null) : null;

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.title}>Mapa de precios</Text>
        <Text style={styles.subtitle}>
          {product?.label_es} · {points.length} reportes recientes
          {median !== undefined && median !== null ? ` · mediana ${formatSoles(median)}` : ''}
        </Text>
      </View>

      <FlatList
        horizontal
        data={PRODUCTS.slice(0, 18)}
        keyExtractor={(p) => p.slug}
        contentContainerStyle={styles.chipRow}
        showsHorizontalScrollIndicator={false}
        renderItem={({ item }) => {
          const active = item.slug === productSlug;
          return (
            <Pressable onPress={() => setProductSlug(item.slug)} style={[styles.chip, active && styles.chipActive]}>
              <Text style={[styles.chipText, active && styles.chipTextActive]}>
                {item.icon ?? '🛒'} {item.label_es}
              </Text>
            </Pressable>
          );
        }}
      />

      <View style={styles.mapContainer}>
        {loading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={colors.primary} />
          </View>
        ) : (
          <MapView
            provider={PROVIDER_GOOGLE}
            style={styles.map}
            initialRegion={{
              latitude: LIMA_CENTER.lat,
              longitude: LIMA_CENTER.lng,
              latitudeDelta: 0.25,
              longitudeDelta: 0.25,
            }}
          >
            {points.map((p) => (
              <Marker
                key={p.id}
                coordinate={{ latitude: p.lat, longitude: p.lng }}
                title={p.place_name ?? p.district ?? ''}
                description={`${formatSoles(p.price_soles)} · ${new Date(p.observed_at).toLocaleDateString('es-PE')}`}
                pinColor={pinColorFor(p.price_soles, median)}
                onCalloutPress={() => {
                  Linking.openURL(
                    `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`,
                  );
                }}
              />
            ))}
          </MapView>
        )}
      </View>
    </SafeAreaView>
  );
}

function pinColorFor(price: number, median: number | null) {
  if (median == null) return colors.primary;
  if (price < median * 0.9) return colors.success;
  if (price > median * 1.1) return colors.danger;
  return colors.warning;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  header: { padding: spacing.lg, gap: spacing.xs },
  title: { fontSize: text.xxl, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: text.sm, color: colors.textMuted },
  chipRow: { paddingHorizontal: spacing.lg, gap: spacing.sm, paddingBottom: spacing.md },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primary },
  chipText: { fontSize: text.sm, color: colors.text },
  chipTextActive: { color: colors.textInverse, fontWeight: '600' },
  mapContainer: { flex: 1 },
  map: { flex: 1 },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
