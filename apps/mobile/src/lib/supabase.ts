import { createMobileClient, type Database } from '@cuanto/supabase';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import type { SupabaseClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY ?? '';

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.warn(
    '[supabase] Falta EXPO_PUBLIC_SUPABASE_URL / EXPO_PUBLIC_SUPABASE_ANON_KEY en el .env',
  );
}

// SecureStore tiene un límite de 2KB por entrada en iOS; las sesiones de
// Supabase suelen ser de ~1KB pero defendemos en profundidad cayendo a
// almacenamiento simple en web. En Android no hay límite práctico.
const secureStorage = {
  async getItem(key: string) {
    if (Platform.OS === 'web') return null;
    return SecureStore.getItemAsync(key);
  },
  async setItem(key: string, value: string) {
    if (Platform.OS === 'web') return;
    await SecureStore.setItemAsync(key, value);
  },
  async removeItem(key: string) {
    if (Platform.OS === 'web') return;
    await SecureStore.deleteItemAsync(key);
  },
};

export const supabase: SupabaseClient<Database> = createMobileClient(
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  secureStorage,
);
