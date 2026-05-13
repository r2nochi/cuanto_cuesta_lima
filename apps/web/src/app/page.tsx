import Link from 'next/link';
import { formatSoles, PRODUCTS } from '@cuanto/shared';
import { createSupabaseServerClient } from '@/lib/supabase-server';

export const revalidate = 300;

const FEATURED = [
  'pollo_entero_kg',
  'huevo_rosado_kg',
  'arroz_costeno_kg',
  'gasolina_90_gal',
  'balon_glp_10kg',
  'papa_amarilla_kg',
];

export default async function LandingPage() {
  const supabase = await createSupabaseServerClient();

  const { data: medians } = await supabase
    .from('price_medians_lima_7d')
    .select('product_slug,median_price,sample_size')
    .in('product_slug', FEATURED);

  const { count: reportsCount } = await supabase
    .from('price_reports')
    .select('*', { count: 'exact', head: true })
    .eq('status', 'verified');

  return (
    <div className="flex flex-col gap-12">
      <section className="text-center">
        <h1 className="mx-auto max-w-3xl text-5xl font-bold leading-tight tracking-tight md:text-6xl">
          ¿Cuánto cuesta vivir en Lima esta semana?
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-lg text-ink-muted">
          Precios reales de mercados, supermercados, bodegas y grifos, reportados por la comunidad y
          datos públicos. Sin titulares vagos, sin opiniones — solo números.
        </p>
        <div className="mt-8 flex items-center justify-center gap-3">
          <Link href="/canasta" className="btn btn-primary px-6">
            Ver mi canasta
          </Link>
          <Link href="/mapa" className="btn btn-ghost px-6">
            Explorar mapa
          </Link>
        </div>
        {reportsCount != null && (
          <p className="mt-6 text-sm text-ink-muted">
            <span className="font-semibold text-primary">{reportsCount.toLocaleString('es-PE')}</span>{' '}
            precios verificados en las últimas 2 semanas
          </p>
        )}
      </section>

      <section>
        <h2 className="mb-4 text-2xl font-semibold">Mediana esta semana en Lima</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {FEATURED.map((slug) => {
            const product = PRODUCTS.find((p) => p.slug === slug);
            const row = medians?.find((m) => m.product_slug === slug);
            if (!product) return null;
            return (
              <Link
                key={slug}
                href={`/producto/${slug}`}
                className="card transition hover:border-primary hover:shadow-md"
              >
                <div className="text-3xl">{product.icon ?? '🛒'}</div>
                <div className="mt-2 text-sm text-ink-muted">{product.label_es}</div>
                <div className="mt-1 text-2xl font-bold">
                  {row ? formatSoles(row.median_price) : '—'}
                </div>
                <div className="text-xs text-ink-muted">
                  {row?.sample_size ? `${row.sample_size} reportes` : 'Sin datos esta semana'} · por{' '}
                  {product.unit}
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="card bg-bg text-white">
        <h2 className="text-2xl font-semibold">Descarga la app móvil</h2>
        <p className="mt-2 text-slate-300">
          Reporta precios en 15 segundos. Toma foto, captura tu ubicación, y ya. Ganas puntos por
          cada reporte verificado.
        </p>
        <div className="mt-4 flex gap-3">
          <a
            href="#"
            className="rounded-lg bg-white px-4 py-3 text-sm font-medium text-ink hover:bg-slate-100"
          >
            📱 Próximamente en Play Store
          </a>
        </div>
      </section>
    </div>
  );
}
