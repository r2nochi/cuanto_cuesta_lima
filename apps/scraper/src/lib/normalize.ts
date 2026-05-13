/**
 * Normaliza nombres de productos crudos del scraping al `product_slug` del
 * catálogo cerrado. Es una primera capa heurística basada en keywords. Items
 * que no mapean quedan reportados para revisión manual del admin.
 */

type NormalizationRule = {
  slug: string;
  /** Cualquier término debe estar presente (AND). */
  includes: string[];
  /** Si alguno está presente, NO matchea (NOT). */
  excludes?: string[];
};

const RULES: NormalizationRule[] = [
  // Carnes y pollos
  { slug: 'pollo_entero_kg', includes: ['pollo', 'entero'] },
  { slug: 'pollo_pechuga_kg', includes: ['pollo', 'pechuga'] },
  { slug: 'pollo_pierna_kg', includes: ['pollo', 'pierna'] },
  { slug: 'carne_molida_kg', includes: ['carne', 'molida'] },
  { slug: 'bistec_res_kg', includes: ['bistec', 'res'], excludes: ['cerdo'] },
  { slug: 'higado_pollo_kg', includes: ['higado', 'pollo'] },
  { slug: 'pescado_bonito_kg', includes: ['bonito'] },
  { slug: 'pescado_jurel_kg', includes: ['jurel'] },

  // Abarrotes
  { slug: 'arroz_costeno_kg', includes: ['arroz', 'costeno'] },
  { slug: 'arroz_extra_kg', includes: ['arroz', 'extra'] },
  { slug: 'fideos_spaghetti_500g', includes: ['spaghetti'] },
  { slug: 'fideos_codo_500g', includes: ['fideos', 'codo'] },
  { slug: 'aceite_vegetal_lt', includes: ['aceite', 'vegetal'] },
  { slug: 'azucar_rubia_kg', includes: ['azucar', 'rubia'] },
  { slug: 'azucar_blanca_kg', includes: ['azucar', 'blanca'] },
  { slug: 'sal_kg', includes: ['sal'], excludes: ['salsa', 'salchicha'] },
  { slug: 'leche_evaporada_400g', includes: ['leche', 'evaporada'] },
  { slug: 'atun_lata_170g', includes: ['atun', 'lata'] },
  { slug: 'lentejas_kg', includes: ['lentejas'] },
  { slug: 'frejol_canario_kg', includes: ['frejol', 'canario'] },

  // Frutas
  { slug: 'platano_seda_kg', includes: ['platano', 'seda'] },
  { slug: 'manzana_kg', includes: ['manzana'], excludes: ['mermelada'] },
  { slug: 'palta_fuerte_kg', includes: ['palta', 'fuerte'] },
  { slug: 'palta_hass_kg', includes: ['palta', 'hass'] },
  { slug: 'limon_sutil_kg', includes: ['limon', 'sutil'] },

  // Verduras
  { slug: 'papa_amarilla_kg', includes: ['papa', 'amarilla'] },
  { slug: 'papa_blanca_kg', includes: ['papa', 'blanca'] },
  { slug: 'cebolla_roja_kg', includes: ['cebolla', 'roja'] },
  { slug: 'tomate_kg', includes: ['tomate'], excludes: ['salsa', 'kétchup', 'ketchup'] },
  { slug: 'zanahoria_kg', includes: ['zanahoria'] },
  { slug: 'ajo_kg', includes: ['ajo'], excludes: ['vinagre'] },
  { slug: 'choclo_und', includes: ['choclo'] },

  // Lácteos
  { slug: 'huevo_rosado_kg', includes: ['huevo', 'rosado'] },
  { slug: 'huevo_blanco_kg', includes: ['huevo', 'blanco'] },
  { slug: 'queso_fresco_kg', includes: ['queso', 'fresco'] },
  { slug: 'leche_fresca_lt', includes: ['leche', 'fresca'] },

  // Panadería
  { slug: 'pan_frances_und', includes: ['pan', 'frances'] },
  { slug: 'pan_integral_und', includes: ['pan', 'integral'] },
  { slug: 'pan_molde_und', includes: ['pan', 'molde'] },

  // Gas
  { slug: 'balon_glp_10kg', includes: ['balon', '10'] },
  { slug: 'balon_glp_5kg', includes: ['balon', '5'] },

  // Bebidas
  { slug: 'agua_botella_625ml', includes: ['agua', '625'] },
  { slug: 'gaseosa_15lt', includes: ['gaseosa', '1.5'] },
  { slug: 'cerveza_lata_355ml', includes: ['cerveza', 'lata'] },
];

function strip(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9. ]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeProductName(raw: string): string | null {
  const s = strip(raw);
  for (const rule of RULES) {
    const matches = rule.includes.every((kw) => s.includes(kw));
    if (!matches) continue;
    if (rule.excludes?.some((kw) => s.includes(kw))) continue;
    return rule.slug;
  }
  return null;
}
