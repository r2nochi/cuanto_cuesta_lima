import { useRouter } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import {
  PRODUCTS,
  PRODUCT_CATEGORIES,
  formatSoles,
  productsByCategory,
} from '@cuanto/shared';
import { type NearestPlaceRow, createPriceReport, getNearestPlaces } from '@cuanto/supabase';
import { Button } from '../../src/components/Button';
import { uploadReportPhoto } from '../../src/lib/cloudinary';
import { supabase } from '../../src/lib/supabase';
import { colors, radius, spacing, text } from '../../src/lib/theme';

type Step = 'photo' | 'location' | 'product' | 'review';

type Coord = { lat: number; lng: number };

export default function ReportScreen() {
  const router = useRouter();
  const [step, setStep] = useState<Step>('photo');
  const [photoUri, setPhotoUri] = useState<string | null>(null);
  const [coord, setCoord] = useState<Coord | null>(null);
  const [places, setPlaces] = useState<NearestPlaceRow[]>([]);
  const [selectedPlaceId, setSelectedPlaceId] = useState<string | null>(null);
  const [productSlug, setProductSlug] = useState<string | null>(null);
  const [priceStr, setPriceStr] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [categoryFilter, setCategoryFilter] = useState<string | null>(null);

  // Paso 1 — foto
  const takePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Sin permiso de cámara', 'Habilita la cámara en ajustes para reportar.');
      return;
    }
    const res = await ImagePicker.launchCameraAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
      allowsEditing: false,
    });
    if (!res.canceled && res.assets[0]) {
      setPhotoUri(res.assets[0].uri);
      setStep('location');
    }
  };

  const pickPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Sin permiso', 'Habilita acceso a fotos en ajustes.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.7,
    });
    if (!res.canceled && res.assets[0]) {
      setPhotoUri(res.assets[0].uri);
      setStep('location');
    }
  };

  // Paso 2 — GPS
  const captureLocation = async () => {
    const perm = await Location.requestForegroundPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Sin permiso', 'Necesitamos tu ubicación para registrar el reporte.');
      return;
    }
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
    const c = { lat: pos.coords.latitude, lng: pos.coords.longitude };
    setCoord(c);

    const { data: near } = await getNearestPlaces(supabase, c.lat, c.lng, 150, 8);
    setPlaces(near ?? []);
    setStep('product');
  };

  // Paso 4 — enviar
  const submit = async () => {
    if (!photoUri || !coord || !productSlug || !priceStr) {
      Alert.alert('Faltan datos', 'Completa todos los pasos antes de enviar.');
      return;
    }
    const price = Number(priceStr.replace(',', '.'));
    if (!Number.isFinite(price) || price <= 0) {
      Alert.alert('Precio inválido', 'Ingresa un precio mayor a 0.');
      return;
    }

    try {
      setSubmitting(true);
      const photo = await uploadReportPhoto(photoUri);
      const { error } = await createPriceReport(supabase, {
        productSlug,
        priceSoles: price,
        lat: coord.lat,
        lng: coord.lng,
        photoUrl: photo.url,
        photoThumbnailUrl: photo.thumbnailUrl,
        cloudinaryPublicId: photo.publicId,
        placeId: selectedPlaceId ?? undefined,
      });
      if (error) throw error;
      Alert.alert('¡Gracias!', 'Tu reporte se envió. Ganaste +1 punto.', [
        { text: 'OK', onPress: () => router.replace('/(tabs)') },
      ]);
      reset();
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error desconocido';
      Alert.alert('No pudimos enviar', message);
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setStep('photo');
    setPhotoUri(null);
    setCoord(null);
    setPlaces([]);
    setSelectedPlaceId(null);
    setProductSlug(null);
    setPriceStr('');
    setCategoryFilter(null);
  };

  const visibleProducts = categoryFilter
    ? productsByCategory(categoryFilter)
    : PRODUCTS.slice(0, 30);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.stepper}>
          {(['photo', 'location', 'product', 'review'] as Step[]).map((s, i) => (
            <View key={s} style={[styles.stepDot, step === s && styles.stepDotActive]}>
              <Text style={[styles.stepText, step === s && styles.stepTextActive]}>{i + 1}</Text>
            </View>
          ))}
        </View>

        {step === 'photo' && (
          <View style={styles.section}>
            <Text style={styles.title}>1. Toma foto del precio</Text>
            <Text style={styles.help}>
              Foto clara del cartel, etiqueta o pizarra donde se ve el precio. No subas selfies.
            </Text>
            <Button label="📸 Abrir cámara" onPress={takePhoto} />
            <Button label="🖼️ Elegir de galería" onPress={pickPhoto} variant="secondary" />
          </View>
        )}

        {step === 'location' && (
          <View style={styles.section}>
            <Text style={styles.title}>2. Captura tu ubicación</Text>
            <Text style={styles.help}>
              Usaremos el GPS para registrar dónde se vio el precio. Asegúrate de estar en el lugar.
            </Text>
            {photoUri && <Image source={{ uri: photoUri }} style={styles.preview} />}
            <Button label="📍 Usar mi ubicación actual" onPress={captureLocation} />
            <Button label="Volver" onPress={() => setStep('photo')} variant="ghost" />
          </View>
        )}

        {step === 'product' && (
          <View style={styles.section}>
            <Text style={styles.title}>3. Elige producto y precio</Text>

            {places.length > 0 && (
              <View style={styles.placesBox}>
                <Text style={styles.help}>¿En qué lugar?</Text>
                {places.map((p) => (
                  <Pressable
                    key={p.id}
                    onPress={() => setSelectedPlaceId(p.id)}
                    style={[
                      styles.placeRow,
                      selectedPlaceId === p.id && styles.placeRowSelected,
                    ]}
                  >
                    <Text style={styles.placeName}>{p.name}</Text>
                    <Text style={styles.placeMeta}>
                      {p.place_type} · {Math.round(p.distance_meters)} m
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}

            <FlatList
              horizontal
              data={[null, ...PRODUCT_CATEGORIES]}
              keyExtractor={(c, i) => (c?.slug ?? 'all') + i}
              contentContainerStyle={styles.chipRow}
              showsHorizontalScrollIndicator={false}
              renderItem={({ item }) => {
                const active = (item?.slug ?? null) === categoryFilter;
                return (
                  <Pressable
                    onPress={() => setCategoryFilter(item?.slug ?? null)}
                    style={[styles.chip, active && styles.chipActive]}
                  >
                    <Text style={[styles.chipText, active && styles.chipTextActive]}>
                      {item?.icon ?? '✨'} {item?.label_es ?? 'Todo'}
                    </Text>
                  </Pressable>
                );
              }}
            />

            <FlatList
              data={visibleProducts}
              keyExtractor={(p) => p.slug}
              renderItem={({ item }) => (
                <Pressable
                  onPress={() => setProductSlug(item.slug)}
                  style={[
                    styles.productRow,
                    productSlug === item.slug && styles.productRowSelected,
                  ]}
                >
                  <Text style={{ fontSize: 22 }}>{item.icon ?? '🛒'}</Text>
                  <View style={styles.flex}>
                    <Text style={styles.productLabel}>{item.label_es}</Text>
                    <Text style={styles.productUnit}>por {item.unit}</Text>
                  </View>
                </Pressable>
              )}
              style={{ maxHeight: 280 }}
              nestedScrollEnabled
            />

            {productSlug && (
              <View>
                <Text style={styles.help}>Precio en S/</Text>
                <TextInput
                  value={priceStr}
                  onChangeText={setPriceStr}
                  keyboardType="decimal-pad"
                  placeholder="Ej. 12.50"
                  placeholderTextColor={colors.textMuted}
                  style={styles.priceInput}
                />
              </View>
            )}

            <Button
              label="Continuar"
              onPress={() => setStep('review')}
              disabled={!productSlug || !priceStr}
            />
            <Button label="Volver" onPress={() => setStep('location')} variant="ghost" />
          </View>
        )}

        {step === 'review' && (
          <View style={styles.section}>
            <Text style={styles.title}>4. Revisa y envía</Text>
            {photoUri && <Image source={{ uri: photoUri }} style={styles.preview} />}
            <View style={styles.reviewBox}>
              <Text style={styles.reviewLine}>
                <Text style={styles.bold}>Producto:</Text>{' '}
                {productSlug ? PRODUCTS.find((p) => p.slug === productSlug)?.label_es : ''}
              </Text>
              <Text style={styles.reviewLine}>
                <Text style={styles.bold}>Precio:</Text> {formatSoles(Number(priceStr))}
              </Text>
              {coord && (
                <Text style={styles.reviewLine}>
                  <Text style={styles.bold}>Ubicación:</Text> {coord.lat.toFixed(5)},{' '}
                  {coord.lng.toFixed(5)}
                </Text>
              )}
            </View>

            {submitting ? (
              <ActivityIndicator color={colors.primary} size="large" />
            ) : (
              <>
                <Button label="✓ Enviar reporte" onPress={submit} />
                <Button label="Volver" onPress={() => setStep('product')} variant="ghost" />
              </>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  content: { padding: spacing.lg, gap: spacing.md },
  flex: { flex: 1 },
  stepper: { flexDirection: 'row', gap: spacing.sm, justifyContent: 'center' },
  stepDot: {
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotActive: { backgroundColor: colors.primary },
  stepText: { color: colors.textMuted, fontWeight: '700' },
  stepTextActive: { color: colors.textInverse },
  section: { gap: spacing.md },
  title: { fontSize: text.xl, fontWeight: '700', color: colors.text },
  help: { fontSize: text.sm, color: colors.textMuted },
  bold: { fontWeight: '600' },
  preview: { width: '100%', height: 200, borderRadius: radius.md, resizeMode: 'cover' },
  placesBox: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  placeRow: {
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: radius.sm,
  },
  placeRowSelected: { backgroundColor: colors.border },
  placeName: { fontSize: text.base, color: colors.text, fontWeight: '500' },
  placeMeta: { fontSize: text.xs, color: colors.textMuted },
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
  productRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.card,
    borderRadius: radius.sm,
    marginBottom: spacing.xs,
    borderWidth: 1,
    borderColor: colors.border,
  },
  productRowSelected: { borderColor: colors.primary, borderWidth: 2 },
  productLabel: { fontSize: text.base, color: colors.text, fontWeight: '500' },
  productUnit: { fontSize: text.xs, color: colors.textMuted },
  priceInput: {
    backgroundColor: colors.card,
    color: colors.text,
    fontSize: text.xxl,
    fontWeight: '700',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    textAlign: 'center',
  },
  reviewBox: {
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    gap: spacing.xs,
  },
  reviewLine: { fontSize: text.sm, color: colors.text },
});
