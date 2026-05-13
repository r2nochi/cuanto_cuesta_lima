import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { formatSoles, getProduct } from '@cuanto/shared';
import { getPlace, getReportsAtPlace } from '@cuanto/supabase';
import { Button } from '../../src/components/Button';
import { Card } from '../../src/components/Card';
import { supabase } from '../../src/lib/supabase';
import { colors, spacing, text } from '../../src/lib/theme';

type PlaceInfo = {
  id: string;
  name: string;
  place_type: string;
  chain_slug: string | null;
  district: string | null;
  address_text: string | null;
  is_sponsored: boolean;
};

type Report = {
  id: string;
  product_slug: string;
  price_soles: number;
  observed_at: string;
  source: string;
};

export default function PlaceDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [loading, setLoading] = useState(true);
  const [place, setPlace] = useState<PlaceInfo | null>(null);
  const [reports, setReports] = useState<Report[]>([]);

  useEffect(() => {
    if (!id) return;
    let cancelled = false;
    async function load() {
      const [placeRes, reportsRes] = await Promise.all([
        getPlace(supabase, id),
        getReportsAtPlace(supabase, id),
      ]);
      if (cancelled) return;
      setPlace(placeRes.data ?? null);
      setReports((reportsRes.data ?? []) as Report[]);
      setLoading(false);
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  if (!place) {
    return (
      <View style={styles.loading}>
        <Text style={styles.empty}>No encontramos este lugar.</Text>
      </View>
    );
  }

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Text style={styles.title}>{place.name}</Text>
      <Text style={styles.meta}>
        {place.place_type}
        {place.chain_slug ? ` · ${place.chain_slug}` : ''}
        {place.district ? ` · ${place.district}` : ''}
      </Text>
      {place.address_text && <Text style={styles.address}>{place.address_text}</Text>}

      <Button
        label="Abrir en Google Maps"
        onPress={() => {
          if (place.address_text) {
            Linking.openURL(
              `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.address_text + ' ' + (place.district ?? ''))}`,
            );
          }
        }}
      />

      <Text style={styles.section}>Reportes recientes ({reports.length})</Text>
      {reports.map((r) => {
        const p = getProduct(r.product_slug);
        return (
          <Card key={r.id} style={styles.row}>
            <View style={{ flex: 1 }}>
              <Text style={styles.rowLabel}>{p?.label_es ?? r.product_slug}</Text>
              <Text style={styles.rowDate}>
                {new Date(r.observed_at).toLocaleDateString('es-PE')} · {r.source}
              </Text>
            </View>
            <Text style={styles.rowPrice}>{formatSoles(r.price_soles)}</Text>
          </Card>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: spacing.lg, gap: spacing.md, backgroundColor: '#F8FAFC' },
  title: { fontSize: text.xxl, fontWeight: '700', color: colors.text },
  meta: { fontSize: text.sm, color: colors.textMuted },
  address: { fontSize: text.sm, color: colors.text },
  section: { fontSize: text.lg, fontWeight: '600', color: colors.text, marginTop: spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', padding: spacing.md },
  rowLabel: { fontSize: text.base, color: colors.text, fontWeight: '500' },
  rowDate: { fontSize: text.xs, color: colors.textMuted },
  rowPrice: { fontSize: text.lg, fontWeight: '700', color: colors.primary },
  empty: { color: colors.textMuted, fontSize: text.base },
});
