import { formatDate } from '@cuanto/shared';
import { createSupabaseServerClient } from '@/lib/supabase-server';
import { SponsorToggle } from './sponsor-toggle';

export const dynamic = 'force-dynamic';

export default async function PlacesAdmin({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; tipo?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createSupabaseServerClient();

  let q = supabase
    .from('places')
    .select('id,name,place_type,chain_slug,district,address_text,is_sponsored,sponsor_until')
    .order('name')
    .limit(100);

  if (sp.q) q = q.ilike('name', `%${sp.q}%`);
  if (sp.tipo)
    q = q.eq(
      'place_type',
      sp.tipo as 'mercado' | 'supermercado' | 'bodega' | 'grifo' | 'minimarket' | 'ambulante' | 'otro',
    );

  const { data: places } = await q;

  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1 className="text-3xl font-bold">Lugares</h1>
        <p className="text-ink-muted">
          Mercados, supermercados, bodegas y grifos. Marca lugares como patrocinados para que
          aparezcan destacados en el feed.
        </p>
      </header>

      <form method="get" className="card flex flex-wrap gap-3">
        <input
          name="q"
          defaultValue={sp.q ?? ''}
          placeholder="Buscar por nombre…"
          className="input h-9 max-w-xs"
        />
        <select name="tipo" defaultValue={sp.tipo ?? ''} className="input h-9 max-w-[180px]">
          <option value="">Todos los tipos</option>
          <option value="mercado">Mercado</option>
          <option value="supermercado">Supermercado</option>
          <option value="bodega">Bodega</option>
          <option value="grifo">Grifo</option>
          <option value="minimarket">Minimarket</option>
          <option value="ambulante">Ambulante</option>
          <option value="otro">Otro</option>
        </select>
        <button className="btn btn-primary h-9 px-4 text-sm" type="submit">
          Buscar
        </button>
      </form>

      <div className="card overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="bg-slate-100 text-left text-xs uppercase text-ink-muted">
            <tr>
              <th className="px-3 py-2">Nombre</th>
              <th className="px-3 py-2">Tipo</th>
              <th className="px-3 py-2">Cadena</th>
              <th className="px-3 py-2">Distrito</th>
              <th className="px-3 py-2">Patrocinado</th>
              <th className="px-3 py-2">Hasta</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(places ?? []).map((p) => (
              <tr key={p.id} className="hover:bg-slate-50">
                <td className="px-3 py-2 font-medium">{p.name}</td>
                <td className="px-3 py-2 text-xs">{p.place_type}</td>
                <td className="px-3 py-2 text-xs">{p.chain_slug ?? '—'}</td>
                <td className="px-3 py-2 text-xs">{p.district ?? '—'}</td>
                <td className="px-3 py-2">
                  <SponsorToggle placeId={p.id} sponsored={p.is_sponsored} />
                </td>
                <td className="px-3 py-2 text-xs text-ink-muted">
                  {p.sponsor_until ? formatDate(p.sponsor_until) : '—'}
                </td>
              </tr>
            ))}
            {(places ?? []).length === 0 && (
              <tr>
                <td colSpan={6} className="px-3 py-12 text-center text-ink-muted">
                  Sin resultados.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
