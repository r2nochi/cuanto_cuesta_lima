/**
 * Carga las geometrías de los 43 distritos de Lima Metropolitana a la tabla
 * public.districts desde data/lima_districts.geojson.
 *
 * Formato esperado: FeatureCollection con properties.NOMBDIST (o NAME)
 * matching exacto con el catálogo en packages/shared/src/districts.ts.
 *
 * Fuentes posibles del GeoJSON:
 *   - Geo IDE Perú: https://www.geoidep.gob.pe/
 *   - INEI Cartografía Digital
 *   - Portal de datos abiertos del Estado peruano
 *
 * Uso:
 *   pnpm tsx scripts/load_districts.ts
 *
 * Requiere SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY.
 */
import { createClient } from '@supabase/supabase-js';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const GEOJSON_PATH = resolve(__dirname, '..', 'data', 'lima_districts.geojson');

type Feature = {
  type: 'Feature';
  properties: Record<string, unknown>;
  geometry: { type: 'Polygon' | 'MultiPolygon'; coordinates: unknown };
};
type FeatureCollection = { type: 'FeatureCollection'; features: Feature[] };

const NAME_KEYS = ['NOMBDIST', 'name', 'NAME', 'distrito', 'DISTRITO'];

function pickName(props: Record<string, unknown>): string | null {
  for (const k of NAME_KEYS) {
    const v = props[k];
    if (typeof v === 'string' && v.trim()) return v.trim();
  }
  return null;
}

async function main() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error('Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY');
    process.exit(1);
  }

  let raw: string;
  try {
    raw = await readFile(GEOJSON_PATH, 'utf8');
  } catch {
    console.error(`No se encontró ${GEOJSON_PATH}.`);
    console.error('Descarga el GeoJSON oficial de distritos de Lima y guárdalo ahí.');
    process.exit(1);
  }

  const fc = JSON.parse(raw) as FeatureCollection;
  if (fc.type !== 'FeatureCollection' || !Array.isArray(fc.features)) {
    throw new Error('GeoJSON inválido: se esperaba FeatureCollection');
  }

  const supabase = createClient(url, key, { auth: { persistSession: false } });

  let updated = 0;
  let skipped = 0;
  for (const f of fc.features) {
    const name = pickName(f.properties);
    if (!name) {
      skipped++;
      continue;
    }

    // Aseguramos MultiPolygon para uniformar
    const geom =
      f.geometry.type === 'Polygon'
        ? { type: 'MultiPolygon', coordinates: [f.geometry.coordinates] }
        : f.geometry;

    // Usamos rpc o SQL directo a través de PostgREST no soporta ST_GeomFromGeoJSON,
    // por eso pasamos por una RPC helper o por el endpoint SQL.
    // Aquí usamos PostgREST + raw SQL via rpc:
    const { error } = await supabase.rpc('upsert_district_geom', {
      p_name: name,
      p_geojson: geom,
    });

    if (error) {
      console.warn(`Error al actualizar ${name}:`, error.message);
      skipped++;
    } else {
      updated++;
    }
  }

  console.info(`Distritos actualizados: ${updated}, omitidos: ${skipped}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
