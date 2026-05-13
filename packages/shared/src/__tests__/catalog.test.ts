import { describe, expect, it } from 'vitest';
import {
  PRODUCTS,
  PRODUCT_CATEGORIES,
  getCategory,
  getProduct,
  isValidProductSlug,
  productsByCategory,
} from '../catalog';

describe('Catálogo de productos', () => {
  it('tiene al menos 70 productos', () => {
    expect(PRODUCTS.length).toBeGreaterThanOrEqual(70);
  });

  it('tiene al menos 10 categorías', () => {
    expect(PRODUCT_CATEGORIES.length).toBeGreaterThanOrEqual(10);
  });

  it('todos los productos referencian una categoría existente', () => {
    const slugs = new Set(PRODUCT_CATEGORIES.map((c) => c.slug));
    for (const p of PRODUCTS) {
      expect(slugs.has(p.category_slug)).toBe(true);
    }
  });

  it('no hay slugs duplicados', () => {
    const set = new Set(PRODUCTS.map((p) => p.slug));
    expect(set.size).toBe(PRODUCTS.length);
  });

  it('todas las unidades son válidas', () => {
    const valid = ['kg', 'und', 'lt', 'gal', 'm3', 'pasaje', 'menu'];
    for (const p of PRODUCTS) {
      expect(valid).toContain(p.unit);
    }
  });
});

describe('helpers', () => {
  it('getProduct devuelve undefined para slug inexistente', () => {
    expect(getProduct('no_existe')).toBeUndefined();
  });

  it('getProduct devuelve el producto correcto', () => {
    const p = getProduct('pollo_entero_kg');
    expect(p?.label_es).toBe('Pollo entero');
  });

  it('isValidProductSlug discrimina correctamente', () => {
    expect(isValidProductSlug('pollo_entero_kg')).toBe(true);
    expect(isValidProductSlug('mi_invento')).toBe(false);
  });

  it('getCategory devuelve la categoría', () => {
    expect(getCategory('carnes')?.label_es).toBe('Carnes y aves');
  });

  it('productsByCategory ordena por display_order', () => {
    const carnes = productsByCategory('carnes');
    expect(carnes.length).toBeGreaterThan(0);
    for (let i = 1; i < carnes.length; i++) {
      expect((carnes[i]?.display_order ?? 0) >= (carnes[i - 1]?.display_order ?? 0)).toBe(true);
    }
  });
});
