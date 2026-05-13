import Image from 'next/image';
import { formatSoles, getProduct, formatDateTime } from '@cuanto/shared';
import { createSupabaseServerClient } from '@/lib/supabase-server';
import { ModerationRow } from './row';

export const dynamic = 'force-dynamic';

export default async function ModerationQueue() {
  const supabase = await createSupabaseServerClient();

  const { data: pending } = await supabase
    .from('price_reports')
    .select(
      'id,reporter_id,product_slug,price_soles,district,observed_at,photo_url,photo_thumbnail_url,place_id,scraper_chain,source',
    )
    .eq('status', 'pending_verification')
    .order('observed_at', { ascending: false })
    .limit(50);

  const rows = pending ?? [];

  // Para cada reporte, buscar la mediana del distrito + producto
  const productDistrictPairs = Array.from(
    new Set(rows.map((r) => `${r.product_slug}|${r.district ?? ''}`)),
  );

  const medianMap = new Map<string, { median_price: number; sample_size: number }>();
  if (productDistrictPairs.length > 0) {
    const { data: medians } = await supabase
      .from('price_medians_7d')
      .select('product_slug,district,median_price,sample_size')
      .in(
        'product_slug',
        rows.map((r) => r.product_slug),
      );
    for (const m of medians ?? []) {
      medianMap.set(`${m.product_slug}|${m.district}`, {
        median_price: m.median_price,
        sample_size: m.sample_size,
      });
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1 className="text-3xl font-bold">Cola de moderación</h1>
        <p className="text-ink-muted">
          Reportes con desviación &gt; 40% vs. mediana del distrito. Aprueba o rechaza con motivo.
        </p>
      </header>

      {rows.length === 0 ? (
        <div className="card text-center text-ink-muted">
          🎉 No hay nada pendiente. Buena gestión.
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {rows.map((r) => {
            const product = getProduct(r.product_slug);
            const median = medianMap.get(`${r.product_slug}|${r.district ?? ''}`);
            const deviation = median
              ? ((r.price_soles - median.median_price) / median.median_price) * 100
              : null;
            return (
              <article key={r.id} className="card flex gap-4 p-4">
                {r.photo_thumbnail_url ? (
                  <Image
                    src={r.photo_thumbnail_url}
                    width={120}
                    height={120}
                    alt=""
                    className="h-32 w-32 shrink-0 rounded-lg object-cover"
                  />
                ) : (
                  <div className="flex h-32 w-32 shrink-0 items-center justify-center rounded-lg bg-slate-200 text-3xl">
                    🛒
                  </div>
                )}
                <div className="flex flex-1 flex-col gap-1">
                  <div className="flex items-center gap-2">
                    <span className="text-2xl">{product?.icon ?? '🛒'}</span>
                    <span className="font-semibold">{product?.label_es ?? r.product_slug}</span>
                    <span className="text-xs text-ink-muted">{r.district ?? 'sin distrito'}</span>
                    <span className="ml-auto rounded bg-slate-200 px-2 py-0.5 text-[10px] uppercase">
                      {r.source}
                      {r.scraper_chain ? ` · ${r.scraper_chain}` : ''}
                    </span>
                  </div>
                  <div className="flex items-baseline gap-4">
                    <span className="text-2xl font-bold text-primary">
                      {formatSoles(r.price_soles)}
                    </span>
                    {median != null && (
                      <span className="text-sm text-ink-muted">
                        Mediana {formatSoles(median.median_price)} · {median.sample_size} reportes
                        {' · '}
                        <span
                          className={
                            deviation == null
                              ? ''
                              : deviation > 0
                                ? 'font-semibold text-danger'
                                : 'font-semibold text-success'
                          }
                        >
                          {deviation != null && (deviation > 0 ? '+' : '')}
                          {deviation?.toFixed(0)}%
                        </span>
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-ink-muted">{formatDateTime(r.observed_at)}</div>
                  <ModerationRow reportId={r.id} />
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
