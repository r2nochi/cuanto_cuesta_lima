/**
 * Carga categorías y productos desde data/product_catalog.json a la BD.
 * Idempotente: usa UPSERT en (slug).
 *
 * Uso:
 *   pnpm tsx scripts/seed_catalog.ts
 *
 * Requiere SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY en el entorno.
 */
import { createClient } from '@supabase/supabase-js';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const CATALOG_PATH = resolve(__dirname, '..', 'data', 'product_catalog.json');

type Category = { slug: string; label_es: string; icon: string; display_order: number };
type Product = {
  slug: string;
  category_slug: string;
  label_es: string;
  unit: string;
  icon?: string;
  display_order: number;
};

async function main() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    console.error('Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY');
    process.exit(1);
  }

  const supabase = createClient(url, key, {
    auth: { persistSession: false },
  });

  const raw = await readFile(CATALOG_PATH, 'utf8');
  const data = JSON.parse(raw) as { categories: Category[]; products: Product[] };

  console.info(`Cargando ${data.categories.length} categorías…`);
  const { error: catErr } = await supabase
    .from('product_categories')
    .upsert(data.categories, { onConflict: 'slug' });
  if (catErr) throw catErr;

  console.info(`Cargando ${data.products.length} productos…`);
  const { error: prodErr } = await supabase
    .from('products')
    .upsert(data.products, { onConflict: 'slug' });
  if (prodErr) throw prodErr;

  console.info('Catálogo sincronizado.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
