import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { formatSoles, getProduct } from '@cuanto/shared';
import {
  type PriceMedianDistrict,
  type PriceMedianLima,
  type PublicPricePoint,
  getAllDistrictMedians,
  getLimaMedian,
  getMapPoints,
} from '@cuanto/supabase';
import { Card } from '../../src/components/Card';
import { supabase } from '../../src/lib/supabase';
import { colors, radius, spacing, text } from '../../src/lib/theme';

export default function ProductDetail() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const [loading, setLoading] = useState(true);
  const [lima, setLima] = useState<Pick<PriceMedianLima, 'median_price' | 'sample_size' | 'min_price' | 'max_price' | 'computed_at'> | null>(null);
  const [districts, setDistricts] = useState<Pick<PriceMedianDistrict, 'district' | 'median_price' | 'sample_size'>[]>([]);
  const [recent, setRecent] = useState<PublicPricePoint[]>([]);

  useEffect(() => {
    let cancelled = false;
    if (!slug) return;
    async function load() {
      const [limaRes, districtsRes, recentRes] = await Promise.all([
        getLimaMedian(supabase, slug),
        getAllDistrictMedians(supabase, slug),
        getMapPoints(supabase, { productSlug: slug, limit: 20 }),
      ]);
      if (cancelled) return;
      setLima(limaRes.data ?? null);
      setDistricts(districtsRes.data ?? []);
      setRecent(recentRes.data ?? []);
      setLoading(false);
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [slug]);

  if (!slug) return null;
  const product = getProduct(slug);

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.header}>
        <Text style={styles.icon}>{product?.icon ?? '🛒'}</Text>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>{product?.label_es}</Text>
          <Text style={styles.unit}>por {product?.unit}</Text>
        </View>
      </View>

      <Card>
        <Text style={styles.cardLabel}>Mediana Lima (últimos 7 días)</Text>
        {lima ? (
          <>
            <Text style={styles.cardPrice}>{formatSoles(lima.median_price)}</Text>
            <Text style={styles.cardHint}>
              Rango {formatSoles(lima.min_price)} – {formatSoles(lima.max_price)} ·{' '}
              {lima.sample_size} reportes
            </Text>
          </>
        ) : (
          <Text style={styles.cardHint}>Sin datos suficientes esta semana.</Text>
        )}
      </Card>

      <Text style={styles.sectionTitle}>Por distrito (más barato primero)</Text>
      {districts.length === 0 ? (
        <Text style={styles.empty}>Aún no hay reportes por distrito.</Text>
      ) : (
        <Card style={{ padding: 0 }}>
          {districts.map((d, idx) => (
            <View
              key={d.district}
              style={[styles.row, idx > 0 && styles.rowBorder]}
            >
              <Text style={styles.rowName}>{d.district}</Text>
              <Text style={styles.rowMeta}>{d.sample_size} reportes</Text>
              <Text style={styles.rowPrice}>{formatSoles(d.median_price)}</Text>
            </View>
          ))}
        </Card>
      )}

      <Text style={styles.sectionTitle}>Reportes recientes</Text>
      {recent.map((r) => (
        <Card key={r.id} style={styles.recentCard}>
          <View style={{ flex: 1 }}>
            <Text style={styles.recentName}>{r.place_name ?? r.district ?? 'Sin lugar'}</Text>
            <Text style={styles.recentMeta}>
              {new Date(r.observed_at).toLocaleDateString('es-PE')} · {r.source}
            </Text>
          </View>
          <Text style={styles.recentPrice}>{formatSoles(r.price_soles)}</Text>
        </Card>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: spacing.lg, gap: spacing.md, backgroundColor: '#F8FAFC' },
  header: { flexDirection: 'row', gap: spacing.md, alignItems: 'center' },
  icon: { fontSize: 48 },
  title: { fontSize: text.xxl, fontWeight: '700', color: colors.text },
  unit: { fontSize: text.sm, color: colors.textMuted },
  cardLabel: { fontSize: text.sm, color: colors.textMuted },
  cardPrice: { fontSize: text.huge, fontWeight: '700', color: colors.primary, marginTop: spacing.xs },
  cardHint: { fontSize: text.xs, color: colors.textMuted, marginTop: spacing.xs },
  sectionTitle: { fontSize: text.lg, fontWeight: '600', color: colors.text, marginTop: spacing.md },
  empty: { color: colors.textMuted, fontSize: text.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  rowBorder: { borderTopWidth: 1, borderColor: colors.border },
  rowName: { flex: 1, fontSize: text.base, color: colors.text },
  rowMeta: { fontSize: text.xs, color: colors.textMuted },
  rowPrice: { fontSize: text.base, fontWeight: '700', color: colors.primary, minWidth: 80, textAlign: 'right' },
  recentCard: { flexDirection: 'row', alignItems: 'center', padding: spacing.md, borderRadius: radius.md },
  recentName: { fontSize: text.base, color: colors.text, fontWeight: '500' },
  recentMeta: { fontSize: text.xs, color: colors.textMuted },
  recentPrice: { fontSize: text.lg, fontWeight: '700', color: colors.primary },
});
