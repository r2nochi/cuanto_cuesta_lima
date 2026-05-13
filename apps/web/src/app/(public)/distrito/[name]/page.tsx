import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { LIMA_DISTRICTS, formatSoles, getProduct, isLimaDistrict } from '@cuanto/shared';
import { createSupabaseServerClient } from '@/lib/supabase-server';

export const revalidate = 1800;

type Params = { name: string };

export async function generateStaticParams(): Promise<Params[]> {
  return LIMA_DISTRICTS.map((name) => ({ name: encodeURIComponent(name) }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<Params>;
}): Promise<Metadata> {
  const { name } = await params;
  const decoded = decodeURIComponent(name);
  return {
    title: `Precios reales en ${decoded}`,
    description: `Precios actuales de productos básicos, combustibles, gas y servicios en ${decoded}, Lima.`,
  };
}

export default async function DistrictPage({ params }: { params: Promise<Params> }) {
  const { name } = await params;
  const district = decodeURIComponent(name);
  if (!isLimaDistrict(district)) notFound();

  const supabase = await createSupabaseServerClient();
  const { data: medians } = await supabase
    .from('price_medians_7d')
    .select('product_slug,median_price,sample_size')
    .eq('district', district)
    .order('sample_size', { ascending: false })
    .limit(40);

  return (
    <article className="flex flex-col gap-6">
      <header>
        <h1 className="text-3xl font-bold">Precios en {district}</h1>
        <p className="text-ink-muted">
          Mediana de los últimos 7 días reportada por la comunidad y datos públicos.
        </p>
      </header>

      {(medians ?? []).length === 0 ? (
        <p className="card text-ink-muted">
          Aún no tenemos suficientes datos para {district}. Ayuda subiendo precios desde la app
          móvil.
        </p>
      ) : (
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {(medians ?? []).map((m) => {
            const p = getProduct(m.product_slug);
            if (!p) return null;
            return (
              <Link
                key={m.product_slug}
                href={`/producto/${m.product_slug}`}
                className="card transition hover:border-primary"
              >
                <div className="text-2xl">{p.icon ?? '🛒'}</div>
                <div className="mt-1 text-sm">{p.label_es}</div>
                <div className="mt-1 text-xl font-bold text-primary">
                  {formatSoles(m.median_price)}
                </div>
                <div className="text-xs text-ink-muted">
                  {m.sample_size} reportes · por {p.unit}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </article>
  );
}
