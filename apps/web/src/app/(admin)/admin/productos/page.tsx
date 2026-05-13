import { PRODUCTS, PRODUCT_CATEGORIES, type Product } from '@cuanto/shared';
import { createSupabaseServerClient } from '@/lib/supabase-server';
import { ProductToggle } from './toggle';

export const dynamic = 'force-dynamic';

export default async function ProductsAdmin() {
  const supabase = await createSupabaseServerClient();
  const { data: dbProducts } = await supabase
    .from('products')
    .select('slug,active,label_es,category_slug,unit,display_order');

  const byCategory = new Map<string, Product[]>();
  for (const p of PRODUCTS) {
    const arr = byCategory.get(p.category_slug) ?? [];
    arr.push(p);
    byCategory.set(p.category_slug, arr);
  }

  const activeMap = new Map((dbProducts ?? []).map((p) => [p.slug, p.active] as const));

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-3xl font-bold">Productos del catálogo</h1>
        <p className="text-ink-muted">
          Catálogo cerrado, definido en <code>data/product_catalog.json</code>. Aquí puedes
          desactivar productos sin removerlos del código.
        </p>
      </header>

      {PRODUCT_CATEGORIES.map((cat) => {
        const items = byCategory.get(cat.slug) ?? [];
        if (items.length === 0) return null;
        return (
          <section key={cat.slug} className="card">
            <h2 className="mb-3 text-lg font-semibold">
              {cat.icon} {cat.label_es}
            </h2>
            <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
              {items.map((p) => {
                const active = activeMap.get(p.slug) ?? true;
                return (
                  <div
                    key={p.slug}
                    className="flex items-center gap-3 rounded-lg border border-slate-100 px-3 py-2"
                  >
                    <span className="text-xl">{p.icon ?? '🛒'}</span>
                    <div className="flex-1">
                      <div className="text-sm font-medium">{p.label_es}</div>
                      <div className="text-xs text-ink-muted">
                        por {p.unit} · {p.slug}
                      </div>
                    </div>
                    <ProductToggle slug={p.slug} active={active} />
                  </div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
