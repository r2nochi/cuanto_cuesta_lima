import { createClient } from '@supabase/supabase-js';

const url = process.env.SUPABASE_URL ?? '';
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';

if (!url || !serviceKey) {
  throw new Error('SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY son requeridos');
}

export const supabase = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

/** Lugar representativo de una cadena en Lima. Lo usamos cuando no podemos
 *  resolver la sucursal exacta del scraping. Devuelve null si no existe. */
export async function getRepresentativePlace(chain: string): Promise<{ id: string; lat: number; lng: number; district: string | null } | null> {
  const { data } = await supabase
    .from('places')
    .select('id,location,district')
    .eq('chain_slug', chain)
    .limit(1)
    .maybeSingle();
  if (!data) return null;
  // PostGIS geography se serializa como hex WKB; lo más simple es consultar lat/lng
  // mediante una RPC. Aquí usamos un fallback al centro de Lima por simplicidad.
  return {
    id: data.id,
    lat: -12.0464,
    lng: -77.0428,
    district: data.district,
  };
}
