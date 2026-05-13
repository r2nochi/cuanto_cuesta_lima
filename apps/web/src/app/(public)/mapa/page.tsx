import { PRODUCTS } from '@cuanto/shared';
import { PriceMap } from '@/components/PriceMap';

export const metadata = {
  title: 'Mapa de precios en Lima',
  description: 'Mapa interactivo con precios reales por producto y distrito en Lima Metropolitana.',
};

export default async function MapPage({
  searchParams,
}: {
  searchParams: Promise<{ producto?: string }>;
}) {
  const { producto } = await searchParams;
  const productSlug = producto ?? 'pollo_entero_kg';
  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1 className="text-3xl font-bold">Mapa de precios</h1>
        <p className="text-ink-muted">
          Cada punto es un precio reportado en los últimos 14 días. Verde = barato, rojo = caro.
        </p>
      </header>

      <div className="flex flex-wrap gap-2">
        {PRODUCTS.slice(0, 18).map((p) => {
          const active = p.slug === productSlug;
          return (
            <a
              key={p.slug}
              href={`/mapa?producto=${p.slug}`}
              className={
                'rounded-full px-3 py-1.5 text-sm transition ' +
                (active
                  ? 'bg-primary text-white'
                  : 'bg-slate-200 text-ink hover:bg-slate-300')
              }
            >
              {p.icon ?? '🛒'} {p.label_es}
            </a>
          );
        })}
      </div>

      <div className="h-[70vh] overflow-hidden rounded-2xl border border-slate-200">
        <PriceMap productSlug={productSlug} />
      </div>
    </div>
  );
}
