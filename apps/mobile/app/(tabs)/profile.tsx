import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { LIMA_DISTRICTS, PRODUCTS, formatSoles, getProduct } from '@cuanto/shared';
import { getBasket, getMyProfile, getMyReports, setBasket, updateMyProfile } from '@cuanto/supabase';
import { Button } from '../../src/components/Button';
import { Card } from '../../src/components/Card';
import { useAuth } from '../../src/hooks/useAuth';
import { supabase } from '../../src/lib/supabase';
import { colors, radius, spacing, text } from '../../src/lib/theme';

type Profile = {
  display_name: string;
  home_district: string | null;
  points: number;
  reports_count: number;
  verified_reports_count: number;
};

export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [basket, setBasketState] = useState<string[]>([]);
  const [reportsCount, setReportsCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [editingBasket, setEditingBasket] = useState(false);
  const [savingBasket, setSavingBasket] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    const [p, b, r] = await Promise.all([
      getMyProfile(supabase, user.id),
      getBasket(supabase, user.id),
      getMyReports(supabase, user.id, 1),
    ]);
    if (p.data) {
      setProfile({
        display_name: p.data.display_name,
        home_district: p.data.home_district,
        points: p.data.points,
        reports_count: p.data.reports_count,
        verified_reports_count: p.data.verified_reports_count,
      });
    }
    if (b.data) setBasketState(b.data.map((row) => row.product_slug));
    if (r.data) setReportsCount(r.data.length);
    setLoading(false);
  }, [user]);

  useEffect(() => {
    void load();
  }, [load]);

  const setDistrict = async (d: string) => {
    if (!user) return;
    await updateMyProfile(supabase, user.id, { home_district: d });
    setProfile((p) => (p ? { ...p, home_district: d } : p));
  };

  const toggleBasketItem = (slug: string) => {
    setBasketState((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug],
    );
  };

  const saveBasket = async () => {
    if (!user) return;
    setSavingBasket(true);
    const { error } = await setBasket(supabase, user.id, basket);
    setSavingBasket(false);
    if (error) {
      Alert.alert('No pudimos guardar', error.message);
    } else {
      setEditingBasket(false);
    }
  };

  const basketProducts = useMemo(
    () => basket.map((s) => getProduct(s)).filter(Boolean),
    [basket],
  );

  if (loading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <Card>
          <Text style={styles.name}>{profile?.display_name}</Text>
          <Text style={styles.email}>{user?.email}</Text>
          <View style={styles.statsRow}>
            <Stat label="Puntos" value={profile?.points ?? 0} />
            <Stat label="Reportes" value={profile?.reports_count ?? 0} />
            <Stat label="Verificados" value={profile?.verified_reports_count ?? 0} />
          </View>
        </Card>

        <View>
          <Text style={styles.sectionTitle}>Tu distrito</Text>
          <Text style={styles.sectionHint}>
            Usamos esto para mostrarte precios cerca de ti.
          </Text>
          <FlatList
            horizontal
            data={LIMA_DISTRICTS}
            keyExtractor={(d) => d}
            contentContainerStyle={styles.chipRow}
            showsHorizontalScrollIndicator={false}
            renderItem={({ item }) => {
              const active = item === profile?.home_district;
              return (
                <Pressable
                  onPress={() => setDistrict(item)}
                  style={[styles.chip, active && styles.chipActive]}
                >
                  <Text style={[styles.chipText, active && styles.chipTextActive]}>{item}</Text>
                </Pressable>
              );
            }}
          />
        </View>

        <View>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Tu canasta ({basket.length})</Text>
            <Pressable onPress={() => setEditingBasket((v) => !v)}>
              <Text style={styles.link}>{editingBasket ? 'Cancelar' : 'Editar'}</Text>
            </Pressable>
          </View>

          {editingBasket ? (
            <>
              <Text style={styles.sectionHint}>
                Toca los productos que compras seguido (máx. 40).
              </Text>
              <View style={styles.grid}>
                {PRODUCTS.map((p) => {
                  const active = basket.includes(p.slug);
                  return (
                    <Pressable
                      key={p.slug}
                      onPress={() => toggleBasketItem(p.slug)}
                      style={[styles.tile, active && styles.tileActive]}
                    >
                      <Text style={{ fontSize: 22 }}>{p.icon ?? '🛒'}</Text>
                      <Text style={[styles.tileLabel, active && styles.tileLabelActive]}>
                        {p.label_es}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
              <Button
                label={savingBasket ? 'Guardando…' : 'Guardar canasta'}
                onPress={saveBasket}
                loading={savingBasket}
              />
            </>
          ) : basketProducts.length === 0 ? (
            <Text style={styles.empty}>Aún no eliges productos. Toca "Editar".</Text>
          ) : (
            <View style={styles.basketList}>
              {basketProducts.map((p) =>
                p ? (
                  <Text key={p.slug} style={styles.basketItem}>
                    {p.icon ?? '🛒'} {p.label_es}
                  </Text>
                ) : null,
              )}
            </View>
          )}
        </View>

        <Button
          label="Cerrar sesión"
          onPress={() => {
            Alert.alert('¿Salir?', 'Tendrás que volver a ingresar.', [
              { text: 'Cancelar' },
              { text: 'Salir', style: 'destructive', onPress: () => void signOut() },
            ]);
          }}
          variant="ghost"
        />

        <Text style={styles.footer}>v0.1.0 · Hecho con datos públicos de Lima · {formatSoles(0)}</Text>
        {reportsCount > 0 && null}
      </ScrollView>
    </SafeAreaView>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View style={styles.statBox}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  loading: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: spacing.lg, gap: spacing.lg },
  name: { fontSize: text.xl, fontWeight: '700', color: colors.text },
  email: { fontSize: text.sm, color: colors.textMuted, marginBottom: spacing.md },
  statsRow: { flexDirection: 'row', gap: spacing.md },
  statBox: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: text.xxl, fontWeight: '700', color: colors.primary },
  statLabel: { fontSize: text.xs, color: colors.textMuted },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sectionTitle: { fontSize: text.lg, fontWeight: '600', color: colors.text },
  sectionHint: { fontSize: text.xs, color: colors.textMuted, marginBottom: spacing.sm },
  chipRow: { gap: spacing.sm, paddingBottom: spacing.sm },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    backgroundColor: colors.border,
  },
  chipActive: { backgroundColor: colors.primary },
  chipText: { fontSize: text.sm, color: colors.text },
  chipTextActive: { color: colors.textInverse, fontWeight: '600' },
  link: { color: colors.primary, fontSize: text.sm, fontWeight: '600' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tile: {
    width: '31%',
    aspectRatio: 1,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  tileActive: { borderColor: colors.primary, borderWidth: 2, backgroundColor: '#E0F2FE' },
  tileLabel: { fontSize: 10, color: colors.text, textAlign: 'center', marginTop: 4 },
  tileLabelActive: { fontWeight: '600' },
  empty: { color: colors.textMuted, fontSize: text.sm },
  basketList: { gap: spacing.xs },
  basketItem: { fontSize: text.base, color: colors.text, paddingVertical: 4 },
  footer: { color: colors.textMuted, fontSize: text.xs, textAlign: 'center', marginTop: spacing.lg },
});
