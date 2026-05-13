import { PRODUCTS, PRODUCT_CATEGORIES } from '@cuanto/shared';
import { createSupabaseServerClient } from '@/lib/supabase-server';
import { CoverageHeatmap } from '@/components/admin/Heatmap';
import {
  CategoryPieChart,
  DailyLineChart,
  DistrictBarChart,
} from '@/components/admin/Charts';

export const dynamic = 'force-dynamic';

const DAY_MS = 86_400_000;

export default async function AdminDashboard() {
  const supabase = await createSupabaseServerClient();

  const now = Date.now();
  const since7d = new Date(now - 7 * DAY_MS).toISOString();
  const since14d = new Date(now - 14 * DAY_MS).toISOString();
  const since60d = new Date(now - 60 * DAY_MS).toISOString();
  const since24h = new Date(now - DAY_MS).toISOString();
  const since48h = new Date(now - 2 * DAY_MS).toISOString();

  const [
    todayCount,
    yesterdayCount,
    weekCount,
    prevWeekCount,
    pendingCount,
    verifiedTotalCount,
    coverageRes,
    dailyRes,
    categoryDataRes,
  ] = await Promise.all([
    supabase
      .from('price_reports')
      .select('id', { count: 'exact', head: true })
      .gte('observed_at', since24h),
    supabase
      .from('price_reports')
      .select('id', { count: 'exact', head: true })
      .gte('observed_at', since48h)
      .lt('observed_at', since24h),
    supabase
      .from('price_reports')
      .select('id', { count: 'exact', head: true })
      .gte('observed_at', since7d),
    supabase
      .from('price_reports')
      .select('id', { count: 'exact', head: true })
      .gte('observed_at', since14d)
      .lt('observed_at', since7d),
    supabase
      .from('price_reports')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'pending_verification'),
    supabase
      .from('price_reports')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'verified'),
    supabase
      .from('coverage_by_district_7d')
      .select('district,reports_count')
      .order('reports_count', { ascending: false })
      .limit(15),
    supabase
      .from('price_reports')
      .select('observed_at,source')
      .gte('observed_at', since60d)
      .eq('status', 'verified')
      .limit(50000),
    supabase
      .from('price_reports')
      .select('product_slug')
      .gte('observed_at', since7d)
      .eq('status', 'verified')
      .limit(50000),
  ]);

  // KPIs con delta
  const today = todayCount.count ?? 0;
  const yesterday = yesterdayCount.count ?? 0;
  const week = weekCount.count ?? 0;
  const prevWeek = prevWeekCount.count ?? 0;
  const pending = pendingCount.count ?? 0;
  const verifiedTotal = verifiedTotalCount.count ?? 0;

  const deltaToday = yesterday > 0 ? ((today - yesterday) / yesterday) * 100 : null;
  const deltaWeek = prevWeek > 0 ? ((week - prevWeek) / prevWeek) * 100 : null;

  // Serie diaria
  const dailyMap = new Map<string, { total: number; user: number; scraper: number }>();
  for (let i = 60; i >= 0; i--) {
    const d = new Date(now - i * DAY_MS);
    const key = `${d.getMonth() + 1}/${d.getDate()}`;
    dailyMap.set(key, { total: 0, user: 0, scraper: 0 });
  }
  for (const r of dailyRes.data ?? []) {
    const d = new Date(r.observed_at);
    const key = `${d.getMonth() + 1}/${d.getDate()}`;
    const bucket = dailyMap.get(key);
    if (!bucket) continue;
    bucket.total++;
    if (r.source === 'user') bucket.user++;
    else if (r.source === 'scraper') bucket.scraper++;
  }
  const dailyData = Array.from(dailyMap.entries()).map(([date, v]) => ({ date, ...v }));

  // Distribución por categoría
  const categoryToCount = new Map<string, number>();
  const productToCategory = new Map(PRODUCTS.map((p) => [p.slug, p.category_slug] as const));
  for (const r of categoryDataRes.data ?? []) {
    const cat = productToCategory.get(r.product_slug);
    if (!cat) continue;
    categoryToCount.set(cat, (categoryToCount.get(cat) ?? 0) + 1);
  }
  const categoryLabelMap = new Map(PRODUCT_CATEGORIES.map((c) => [c.slug, c.label_es] as const));
  const categoryData = Array.from(categoryToCount.entries())
    .map(([slug, count]) => ({ category: categoryLabelMap.get(slug) ?? slug, count }))
    .sort((a, b) => b.count - a.count);

  // Top distritos
  const districtData = (coverageRes.data ?? []).map((c) => ({
    district: c.district,
    reports: c.reports_count,
  }));

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-3xl font-bold">Resumen operativo</h1>
        <p className="text-ink-muted">
          Mediciones a fecha {new Date().toLocaleDateString('es-PE')}.
        </p>
      </header>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <KpiCard label="Reportes hoy" value={today} delta={deltaToday} />
        <KpiCard label="Última semana" value={week} delta={deltaWeek} />
        <KpiCard label="Verificados (total)" value={verifiedTotal} />
        <KpiCard label="Pendientes" value={pending} alert={pending > 0} />
      </div>

      <section>
        <h2 className="mb-3 text-xl font-semibold">Densidad de reportes — últimos 7 días</h2>
        <CoverageHeatmap daysBack={7} />
      </section>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="card">
          <h2 className="mb-2 text-lg font-semibold">Top 15 distritos (7 días)</h2>
          {districtData.length > 0 ? (
            <DistrictBarChart data={districtData} />
          ) : (
            <p className="text-sm text-ink-muted">Sin datos aún.</p>
          )}
        </section>
        <section className="card">
          <h2 className="mb-2 text-lg font-semibold">Por categoría (7 días)</h2>
          {categoryData.length > 0 ? (
            <CategoryPieChart data={categoryData} />
          ) : (
            <p className="text-sm text-ink-muted">Sin datos aún.</p>
          )}
        </section>
      </div>

      <section className="card">
        <h2 className="mb-2 text-lg font-semibold">Reportes por día (últimos 60 días)</h2>
        <div className="mb-2 flex gap-4 text-xs text-ink-muted">
          <Legend color="#0EA5E9" label="Total" />
          <Legend color="#10B981" label="Usuario" />
          <Legend color="#F59E0B" label="Scraper" />
        </div>
        <DailyLineChart data={dailyData} />
      </section>

      <ScraperHealth />
    </div>
  );
}

async function ScraperHealth() {
  const supabase = await createSupabaseServerClient();
  const since24h = new Date(Date.now() - DAY_MS).toISOString();

  const { data: lastRuns } = await supabase
    .from('price_reports')
    .select('scraper_chain,observed_at')
    .eq('source', 'scraper')
    .gte('observed_at', since24h)
    .order('observed_at', { ascending: false })
    .limit(500);

  const byChain = new Map<string, { count: number; lastSeen: string }>();
  for (const r of lastRuns ?? []) {
    if (!r.scraper_chain) continue;
    const existing = byChain.get(r.scraper_chain);
    if (!existing) {
      byChain.set(r.scraper_chain, { count: 1, lastSeen: r.observed_at });
    } else {
      existing.count++;
      if (r.observed_at > existing.lastSeen) existing.lastSeen = r.observed_at;
    }
  }

  const chains = Array.from(byChain.entries()).sort((a, b) => b[1].count - a[1].count);

  return (
    <section className="card">
      <h2 className="mb-3 text-lg font-semibold">Salud del scraper — últimas 24h</h2>
      {chains.length === 0 ? (
        <p className="text-sm text-ink-muted">
          El scraper no ha enviado reportes en las últimas 24h. Revisa el servicio en Railway/Fly.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-2 md:grid-cols-3">
          {chains.map(([chain, info]) => (
            <li
              key={chain}
              className="flex items-center justify-between rounded-lg border border-slate-100 px-3 py-2 text-sm"
            >
              <span className="font-medium">{chain}</span>
              <span className="text-xs text-ink-muted">
                {info.count.toLocaleString('es-PE')} ·{' '}
                {new Date(info.lastSeen).toLocaleTimeString('es-PE', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function KpiCard({
  label,
  value,
  delta,
  alert,
}: {
  label: string;
  value: number;
  delta?: number | null;
  alert?: boolean;
}) {
  return (
    <div className={'card text-center ' + (alert ? 'border-warning bg-amber-50' : '')}>
      <div className="text-3xl font-bold text-primary">{value.toLocaleString('es-PE')}</div>
      <div className="text-xs uppercase text-ink-muted">{label}</div>
      {delta != null && (
        <div
          className={
            'mt-1 text-xs font-semibold ' + (delta >= 0 ? 'text-success' : 'text-danger')
          }
        >
          {delta >= 0 ? '↑' : '↓'} {Math.abs(delta).toFixed(0)}%
        </div>
      )}
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1">
      <span
        className="inline-block h-2 w-3 rounded-sm"
        style={{ backgroundColor: color }}
      />
      {label}
    </span>
  );
}
