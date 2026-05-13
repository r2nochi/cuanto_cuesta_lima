import { Link, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { formatSoles, getProduct } from '@cuanto/shared';
import { type BasketTotalRow, getBasketTotal, getMyProfile } from '@cuanto/supabase';
import { Button } from '../../src/components/Button';
import { Card } from '../../src/components/Card';
import { useAuth } from '../../src/hooks/useAuth';
import { supabase } from '../../src/lib/supabase';
import { colors, radius, spacing, text } from '../../src/lib/theme';

export default function HomeScreen() {
  const { user } = useAuth();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [profileName, setProfileName] = useState<string>('');
  const [district, setDistrict] = useState<string | null>(null);
  const [basket, setBasket] = useState<BasketTotalRow[]>([]);

  const load = useCallback(async () => {
    if (!user) return;
    const [profileRes, basketRes] = await Promise.all([
      getMyProfile(supabase, user.id),
      getBasketTotal(supabase),
    ]);
    if (profileRes.data) {
      setProfileName(profileRes.data.display_name);
      setDistrict(profileRes.data.home_district);
    }
    if (basketRes.data) setBasket(basketRes.data);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  const total = basket.reduce((sum, item) => sum + (item.median_price ?? 0), 0);
  const itemsWithPrice = basket.filter((b) => b.median_price != null);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.header}>
          <Text style={styles.greeting}>Hola, {profileName || 'amigo'}</Text>
          <Text style={styles.subtitle}>
            {district ? `Precios en ${district}` : 'Configura tu distrito en tu perfil'}
          </Text>
        </View>

        <Card style={styles.heroCard}>
          <Text style={styles.heroLabel}>Tu canasta esta semana</Text>
          {basket.length === 0 ? (
            <>
              <Text style={styles.emptyTitle}>Tu canasta está vacía</Text>
              <Text style={styles.emptyHint}>
                Elige los productos que compras frecuente para ver cuánto te cuestan en tu zona.
              </Text>
              <Button
                label="Elegir productos"
                onPress={() => router.push('/(tabs)/profile')}
                style={{ marginTop: spacing.md }}
              />
            </>
          ) : (
            <>
              <Text style={styles.heroPrice}>{formatSoles(total)}</Text>
              <Text style={styles.heroHint}>
                {itemsWithPrice.length} de {basket.length} productos con datos recientes
              </Text>
            </>
          )}
        </Card>

        {basket.length > 0 && (
          <View>
            <Text style={styles.sectionTitle}>Productos en tu canasta</Text>
            {basket.map((item) => {
              const p = getProduct(item.product_slug);
              if (!p) return null;
              return (
                <Link key={item.product_slug} href={`/product/${item.product_slug}`} asChild>
                  <Card style={styles.itemCard}>
                    <View style={styles.itemRow}>
                      <Text style={styles.itemIcon}>{p.icon ?? '🛒'}</Text>
                      <View style={styles.flex}>
                        <Text style={styles.itemLabel}>{p.label_es}</Text>
                        <Text style={styles.itemUnit}>por {p.unit}</Text>
                      </View>
                      <View>
                        <Text style={styles.itemPrice}>
                          {item.median_price ? formatSoles(item.median_price) : 'Sin datos'}
                        </Text>
                        {item.source === 'lima' && item.median_price != null && (
                          <Text style={styles.itemBadge}>media Lima</Text>
                        )}
                      </View>
                    </View>
                  </Card>
                </Link>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: spacing.lg, gap: spacing.md },
  flex: { flex: 1 },
  header: { gap: spacing.xs },
  greeting: { fontSize: text.xxl, fontWeight: '700', color: colors.text },
  subtitle: { fontSize: text.sm, color: colors.textMuted },
  heroCard: { backgroundColor: colors.bg, borderColor: colors.bg },
  heroLabel: { color: colors.textMuted, fontSize: text.sm, marginBottom: spacing.sm },
  heroPrice: { color: colors.textInverse, fontSize: text.huge, fontWeight: '700' },
  heroHint: { color: colors.textMuted, fontSize: text.sm, marginTop: spacing.xs },
  emptyTitle: { color: colors.textInverse, fontSize: text.lg, fontWeight: '600' },
  emptyHint: { color: colors.textMuted, fontSize: text.sm, marginTop: spacing.sm },
  sectionTitle: {
    fontSize: text.base,
    fontWeight: '600',
    color: colors.text,
    marginTop: spacing.md,
    marginBottom: spacing.sm,
  },
  itemCard: { padding: spacing.md, marginBottom: spacing.sm },
  itemRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  itemIcon: { fontSize: 28 },
  itemLabel: { fontSize: text.base, fontWeight: '600', color: colors.text },
  itemUnit: { fontSize: text.xs, color: colors.textMuted },
  itemPrice: { fontSize: text.base, fontWeight: '700', color: colors.primary },
  itemBadge: {
    fontSize: 10,
    color: colors.textMuted,
    textAlign: 'right',
    marginTop: 2,
    backgroundColor: colors.border,
    paddingHorizontal: 4,
    borderRadius: radius.sm,
  },
});
