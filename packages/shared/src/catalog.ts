import catalogData from '../../../data/product_catalog.json';

export const PRODUCT_UNITS = ['kg', 'und', 'lt', 'gal', 'm3', 'pasaje', 'menu'] as const;
export type ProductUnit = (typeof PRODUCT_UNITS)[number];

export type ProductCategory = {
  slug: string;
  label_es: string;
  icon: string;
  display_order: number;
};

export type Product = {
  slug: string;
  category_slug: string;
  label_es: string;
  unit: ProductUnit;
  icon?: string;
  display_order: number;
};

const raw = catalogData as { categories: ProductCategory[]; products: Product[] };

export const PRODUCT_CATEGORIES: readonly ProductCategory[] = Object.freeze(raw.categories);
export const PRODUCTS: readonly Product[] = Object.freeze(raw.products);

const productBySlug = new Map(PRODUCTS.map((p) => [p.slug, p] as const));
const categoryBySlug = new Map(PRODUCT_CATEGORIES.map((c) => [c.slug, c] as const));

export function getProduct(slug: string): Product | undefined {
  return productBySlug.get(slug);
}

export function getCategory(slug: string): ProductCategory | undefined {
  return categoryBySlug.get(slug);
}

export function productsByCategory(categorySlug: string): Product[] {
  return PRODUCTS.filter((p) => p.category_slug === categorySlug).sort(
    (a, b) => a.display_order - b.display_order,
  );
}

export function isValidProductSlug(slug: string): boolean {
  return productBySlug.has(slug);
}
