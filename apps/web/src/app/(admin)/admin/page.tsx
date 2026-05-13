import { createSupabaseServerClient } from '@/lib/supabase-server';

export const dynamic = 'force-dynamic';

export default async function AdminHome() {
  const supabase = await createSupabaseServerClient();

  const since24h = new Date(Date.now() - 86_400_000).toISOString();
  const since7d = new Date(Date.now() - 7 * 86_400_000).toISOString();

  const [todayRes, weekRes, pendingRes, monthRes] = await Promise.all([
    supabase
      .from('price_reports')
      .select('id', { count: 'exact', head: true })
      .gte('observed_at', since24h),
    supabase
      .from('price_reports')
      .select('id', { count: 'exact', head: true })
      .gte('observed_at', since7d),
    supabase
      .from('price_reports')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'pending_verification'),
    supabase
      .from('price_reports')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'verified'),
  ]);

  const kpis = [
    { label: 'Hoy', value: todayRes.count ?? 0 },
    { label: 'Última semana', value: weekRes.count ?? 0 },
    { label: 'Pendientes', value: pendingRes.count ?? 0, alert: (pendingRes.count ?? 0) > 0 },
    { label: 'Verificados (todos)', value: monthRes.count ?? 0 },
  ];

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-3xl font-bold">Resumen</h1>
        <p className="text-ink-muted">
          Vista rápida del estado operativo. Heatmap y métricas avanzadas en la Fase 7.
        </p>
      </header>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {kpis.map((k) => (
          <div
            key={k.label}
            className={
              'card text-center ' +
              (k.alert ? 'border-warning bg-amber-50' : '')
            }
          >
            <div className="text-3xl font-bold text-primary">{k.value.toLocaleString('es-PE')}</div>
            <div className="text-xs uppercase text-ink-muted">{k.label}</div>
          </div>
        ))}
      </div>

      <div className="card">
        <h2 className="text-lg font-semibold">Pendientes de moderación</h2>
        {pendingRes.count && pendingRes.count > 0 ? (
          <p className="mt-2 text-sm text-ink-muted">
            Hay {pendingRes.count} reportes esperando revisión.{' '}
            <a href="/admin/moderacion" className="text-primary hover:underline">
              Ir a la cola →
            </a>
          </p>
        ) : (
          <p className="mt-2 text-sm text-ink-muted">Cola vacía. Todo al día.</p>
        )}
      </div>
    </div>
  );
}
