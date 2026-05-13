import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { PRODUCTS, formatSoles, getProduct } from '@cuanto/shared';
import { createSupabaseServerClient } from '@/lib/supabase-server';

export const revalidate = 1800; // 30 min ISR

type Params = { slug: string };

export async function generateStaticParams(): Promise<Params[]> {
  return PRODUCTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) return {};
  return {
    title: `Precio de ${product.label_es.toLowerCase()} en Lima`,
    description: `Cuánto cuesta ${product.label_es.toLowerCase()} esta semana en mercados, supermercados y bodegas de Lima. Precios reales por distrito.`,
  };
}

export default async function ProductPage({ params }: { params: Promise<Params> }) {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) notFound();

  const supabase = await createSupabaseServerClient();
  const [limaRes, districtsRes, recentRes] = await Promise.all([
    supabase
      .from('price_medians_lima_7d')
      .select('median_price,sample_size,min_price,max_price,computed_at')
      .eq('product_slug', slug)
      .maybeSingle(),
    supabase
      .from('price_medians_7d')
      .select('district,median_price,sample_size')
      .eq('product_slug', slug)
      .order('median_price'),
    supabase
      .from('public_price_points')
      .select('id,price_soles,district,place_name,observed_at,source')
      .eq('product_slug', slug)
      .order('observed_at', { ascending: false })
      .limit(15),
  ]);

  const lima = limaRes.data;
  const districts = districtsRes.data ?? [];
  const recent = recentRes.data ?? [];

  return (
    <article className="flex flex-col gap-6">
      <header className="flex items-center gap-4">
        <span className="text-6xl">{product.icon ?? '🛒'}</span>
        <div>
          <h1 className="text-3xl font-bold">{product.label_es}</h1>
          <p className="text-ink-muted">por {product.unit}</p>
        </div>
      </header>

      <section className="card bg-bg text-white">
        <p className="text-sm text-slate-300">Mediana Lima (últimos 7 días)</p>
        {lima ? (
          <>
            <p className="mt-1 text-5xl font-bold">{formatSoles(lima.median_price)}</p>
            <p className="mt-1 text-sm text-slate-400">
              Rango {formatSoles(lima.min_price)} – {formatSoles(lima.max_price)} ·{' '}
              {lima.sample_size} reportes
            </p>
          </>
        ) : (
          <p className="mt-2 text-slate-400">Sin datos suficientes esta semana.</p>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold">Por distrito (más barato primero)</h2>
        {districts.length === 0 ? (
          <p className="card text-ink-muted">Aún no hay reportes por distrito.</p>
        ) : (
          <div className="card divide-y divide-slate-100 p-0">
            {districts.map((d) => (
              <Link
                key={d.district}
                href={`/distrito/${encodeURIComponent(d.district)}`}
                className="flex items-center justify-between px-4 py-3 hover:bg-slate-50"
              >
                <span>{d.district}</span>
                <span className="flex items-center gap-3">
                  <span className="text-xs text-ink-muted">{d.sample_size} reportes</span>
                  <span className="text-lg font-bold text-primary">
                    {formatSoles(d.median_price)}
                  </span>
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="mb-3 text-xl font-semibold">Reportes recientes</h2>
        <ul className="flex flex-col gap-2">
          {recent.map((r) => (
            <li
              key={r.id}
              className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-4 py-3"
            >
              <div>
                <div className="font-medium">{r.place_name ?? r.district ?? '—'}</div>
                <div className="text-xs text-ink-muted">
                  {new Date(r.observed_at).toLocaleDateString('es-PE')} · {r.source}
                </div>
              </div>
              <div className="text-lg font-bold text-primary">{formatSoles(r.price_soles)}</div>
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
