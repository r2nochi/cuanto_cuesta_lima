/**
 * monthly-report
 *
 * Genera un reporte mensual público de inflación callejera. Solo staff
 * (admin/moderator) puede invocar.
 *
 * Query params:
 *   month=YYYY-MM   (requerido)
 *   prev=YYYY-MM    (opcional — para calcular delta vs mes anterior)
 *
 * Retorna JSON con:
 *   - meta: mes, ventana de fechas, total de reportes
 *   - byProduct[]: mediana Lima del mes + delta % vs mes anterior + sample_size
 *   - byDistrict[]: top distritos por volumen
 *   - byCategory[]: distribución
 *
 * Este JSON es el material que se publica como PDF y se envía a prensa.
 */
import { corsHeaders, handleCorsPreflight } from '../_shared/cors.ts';
import { getAuthedClient, getServiceClient } from '../_shared/auth.ts';

function monthRange(monthStr: string): { from: string; to: string } {
  const [yStr, mStr] = monthStr.split('-');
  const year = Number(yStr);
  const month = Number(mStr);
  return {
    from: new Date(Date.UTC(year, month - 1, 1)).toISOString(),
    to: new Date(Date.UTC(year, month, 1)).toISOString(),
  };
}

function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2
    : sorted[mid] ?? null;
}

Deno.serve(async (req) => {
  const cors = handleCorsPreflight(req);
  if (cors) return cors;

  try {
    // Solo staff puede generar el reporte (aunque sea data agregada,
    // protegemos para evitar abuso de queries pesados).
    const authed = getAuthedClient(req);
    const {
      data: { user },
    } = await authed.auth.getUser();
    if (!user) {
      return new Response(JSON.stringify({ error: 'No autenticado' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      });
    }
    const { data: profile } = await authed
      .from('profiles')
      .select('role,is_banned')
      .eq('id', user.id)
      .maybeSingle();
    if (!profile || profile.is_banned || (profile.role !== 'admin' && profile.role !== 'moderator')) {
      return new Response(JSON.stringify({ error: 'No autorizado' }), {
        status: 403,
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      });
    }

    const url = new URL(req.url);
    const month = url.searchParams.get('month');
    const prev = url.searchParams.get('prev');
    if (!month || !/^\d{4}-\d{2}$/.test(month)) {
      return new Response(JSON.stringify({ error: 'month inválido (YYYY-MM)' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      });
    }

    const service = getServiceClient();
    const { from, to } = monthRange(month);

    // Reportes verificados del mes
    const { data: reports } = await service
      .from('price_reports')
      .select('product_slug,price_soles,district')
      .eq('status', 'verified')
      .gte('observed_at', from)
      .lt('observed_at', to)
      .limit(200_000);

    const rows = reports ?? [];

    // Mediana por producto este mes
    const byProductCurrent = new Map<string, number[]>();
    const byDistrict = new Map<string, number>();
    for (const r of rows) {
      const arr = byProductCurrent.get(r.product_slug) ?? [];
      arr.push(r.price_soles);
      byProductCurrent.set(r.product_slug, arr);
      if (r.district) byDistrict.set(r.district, (byDistrict.get(r.district) ?? 0) + 1);
    }

    // Mediana por producto mes anterior (si se pidió)
    const byProductPrev = new Map<string, number[]>();
    if (prev && /^\d{4}-\d{2}$/.test(prev)) {
      const range = monthRange(prev);
      const { data: prevReports } = await service
        .from('price_reports')
        .select('product_slug,price_soles')
        .eq('status', 'verified')
        .gte('observed_at', range.from)
        .lt('observed_at', range.to)
        .limit(200_000);
      for (const r of prevReports ?? []) {
        const arr = byProductPrev.get(r.product_slug) ?? [];
        arr.push(r.price_soles);
        byProductPrev.set(r.product_slug, arr);
      }
    }

    const byProduct = Array.from(byProductCurrent.entries()).map(([slug, prices]) => {
      const currentMedian = median(prices);
      const prevMedian = median(byProductPrev.get(slug) ?? []);
      const deltaPct =
        currentMedian != null && prevMedian != null && prevMedian > 0
          ? ((currentMedian - prevMedian) / prevMedian) * 100
          : null;
      return {
        product_slug: slug,
        median_price: currentMedian,
        prev_median_price: prevMedian,
        delta_pct: deltaPct,
        sample_size: prices.length,
      };
    });

    byProduct.sort((a, b) => (b.delta_pct ?? 0) - (a.delta_pct ?? 0));

    const byDistrictArr = Array.from(byDistrict.entries())
      .map(([district, count]) => ({ district, count }))
      .sort((a, b) => b.count - a.count);

    const result = {
      meta: {
        month,
        prev_month: prev ?? null,
        from,
        to,
        total_reports: rows.length,
        generated_at: new Date().toISOString(),
      },
      byProduct,
      byDistrict: byDistrictArr,
    };

    // Audit log
    await service.from('admin_actions').insert({
      admin_id: user.id,
      action: 'generate_monthly_report',
      target_table: 'price_reports',
      payload: { month, prev, total: rows.length },
    });

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
    });
  } catch (err) {
    if (err instanceof Response) return err;
    const message = err instanceof Error ? err.message : 'Error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
    });
  }
});
