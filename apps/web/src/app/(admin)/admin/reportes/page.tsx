import Link from 'next/link';
import { LIMA_DISTRICTS, PRODUCTS, formatSoles, formatDateTime, getProduct } from '@cuanto/shared';
import { createSupabaseServerClient } from '@/lib/supabase-server';
import { StatusBadge } from './status-badge';
import { StatusSelect } from './status-select';

export const dynamic = 'force-dynamic';

type SP = {
  estado?: string;
  producto?: string;
  distrito?: string;
  fuente?: string;
  pagina?: string;
};

const PAGE_SIZE = 25;

export default async function ReportsTable({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const page = Math.max(0, Number(sp.pagina ?? '0'));
  const from = page * PAGE_SIZE;
  const to = from + PAGE_SIZE - 1;

  const supabase = await createSupabaseServerClient();

  let q = supabase
    .from('price_reports')
    .select(
      'id,reporter_id,product_slug,price_soles,district,observed_at,status,source,scraper_chain,corroborations',
      { count: 'exact' },
    )
    .order('observed_at', { ascending: false })
    .range(from, to);

  if (sp.estado)
    q = q.eq('status', sp.estado as 'verified' | 'pending_verification' | 'rejected');
  if (sp.producto) q = q.eq('product_slug', sp.producto);
  if (sp.distrito) q = q.eq('district', sp.distrito);
  if (sp.fuente) q = q.eq('source', sp.fuente as 'user' | 'scraper' | 'seed');

  const { data: rows, count } = await q;

  const totalPages = count ? Math.ceil(count / PAGE_SIZE) : 0;

  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1 className="text-3xl font-bold">Reportes</h1>
        <p className="text-ink-muted">
          {count?.toLocaleString('es-PE') ?? '—'} resultados con los filtros aplicados.
        </p>
      </header>

      <form method="get" className="card flex flex-wrap gap-3">
        <select name="estado" defaultValue={sp.estado ?? ''} className="input h-9 max-w-[180px]">
          <option value="">Todos los estados</option>
          <option value="verified">Verificado</option>
          <option value="pending_verification">Pendiente</option>
          <option value="rejected">Rechazado</option>
        </select>
        <select name="producto" defaultValue={sp.producto ?? ''} className="input h-9 max-w-[220px]">
          <option value="">Todos los productos</option>
          {PRODUCTS.map((p) => (
            <option key={p.slug} value={p.slug}>
              {p.label_es}
            </option>
          ))}
        </select>
        <select name="distrito" defaultValue={sp.distrito ?? ''} className="input h-9 max-w-[200px]">
          <option value="">Todos los distritos</option>
          {LIMA_DISTRICTS.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <select name="fuente" defaultValue={sp.fuente ?? ''} className="input h-9 max-w-[160px]">
          <option value="">Todas las fuentes</option>
          <option value="user">Usuario</option>
          <option value="scraper">Scraper</option>
          <option value="seed">Seed</option>
        </select>
        <button type="submit" className="btn btn-primary h-9 px-4 text-sm">
          Filtrar
        </button>
        <Link href="/admin/reportes" className="btn btn-ghost h-9 px-4 text-sm">
          Limpiar
        </Link>
      </form>

      <div className="card overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="bg-slate-100 text-left text-xs uppercase text-ink-muted">
            <tr>
              <th className="px-3 py-2">Fecha</th>
              <th className="px-3 py-2">Producto</th>
              <th className="px-3 py-2 text-right">Precio</th>
              <th className="px-3 py-2">Distrito</th>
              <th className="px-3 py-2">Fuente</th>
              <th className="px-3 py-2">Estado</th>
              <th className="px-3 py-2 text-right">Corrob.</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(rows ?? []).map((r) => {
              const p = getProduct(r.product_slug);
              return (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-3 py-2 text-xs text-ink-muted">
                    {formatDateTime(r.observed_at)}
                  </td>
                  <td className="px-3 py-2">
                    {p?.icon ?? '🛒'} {p?.label_es ?? r.product_slug}
                  </td>
                  <td className="px-3 py-2 text-right font-semibold text-primary">
                    {formatSoles(r.price_soles)}
                  </td>
                  <td className="px-3 py-2 text-xs">{r.district ?? '—'}</td>
                  <td className="px-3 py-2 text-xs">
                    {r.source}
                    {r.scraper_chain ? ` · ${r.scraper_chain}` : ''}
                  </td>
                  <td className="px-3 py-2">
                    <StatusSelect reportId={r.id} current={r.status} />
                  </td>
                  <td className="px-3 py-2 text-right text-xs">{r.corroborations}</td>
                </tr>
              );
            })}
            {(rows ?? []).length === 0 && (
              <tr>
                <td colSpan={7} className="px-3 py-12 text-center text-ink-muted">
                  Sin resultados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {totalPages > 1 && (
        <nav className="flex items-center justify-center gap-2">
          {Array.from({ length: Math.min(totalPages, 10) }).map((_, i) => {
            const params = new URLSearchParams();
            if (sp.estado) params.set('estado', sp.estado);
            if (sp.producto) params.set('producto', sp.producto);
            if (sp.distrito) params.set('distrito', sp.distrito);
            if (sp.fuente) params.set('fuente', sp.fuente);
            params.set('pagina', String(i));
            return (
              <Link
                key={i}
                href={`/admin/reportes?${params.toString()}`}
                className={
                  'btn h-8 px-3 text-xs ' +
                  (i === page
                    ? 'btn-primary'
                    : 'border border-slate-200 bg-white hover:bg-slate-100')
                }
              >
                {i + 1}
              </Link>
            );
          })}
        </nav>
      )}

      {/* Render para que tree-shaking no elimine StatusBadge si solo se importa */}
      <span className="hidden">
        <StatusBadge status="verified" />
      </span>
    </div>
  );
}
