import { formatDate } from '@cuanto/shared';
import { createSupabaseServerClient } from '@/lib/supabase-server';
import { UserActions } from './user-actions';

export const dynamic = 'force-dynamic';

export default async function UsersAdmin({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createSupabaseServerClient();

  let q = supabase
    .from('profiles')
    .select('id,display_name,phone,home_district,points,reports_count,verified_reports_count,is_banned,role,created_at')
    .order('points', { ascending: false })
    .limit(100);

  if (sp.q) q = q.ilike('display_name', `%${sp.q}%`);

  const { data: users } = await q;

  return (
    <div className="flex flex-col gap-4">
      <header>
        <h1 className="text-3xl font-bold">Usuarios</h1>
        <p className="text-ink-muted">Ranking por puntos. Solo admins pueden banear o cambiar roles.</p>
      </header>

      <form method="get" className="card flex gap-3">
        <input
          name="q"
          defaultValue={sp.q ?? ''}
          placeholder="Buscar por nombre…"
          className="input h-9 max-w-xs"
        />
        <button className="btn btn-primary h-9 px-4 text-sm" type="submit">
          Buscar
        </button>
      </form>

      <div className="card overflow-x-auto p-0">
        <table className="w-full text-sm">
          <thead className="bg-slate-100 text-left text-xs uppercase text-ink-muted">
            <tr>
              <th className="px-3 py-2">Nombre</th>
              <th className="px-3 py-2">Distrito</th>
              <th className="px-3 py-2 text-right">Puntos</th>
              <th className="px-3 py-2 text-right">Reportes</th>
              <th className="px-3 py-2 text-right">Verif.</th>
              <th className="px-3 py-2">Rol</th>
              <th className="px-3 py-2">Estado</th>
              <th className="px-3 py-2">Desde</th>
              <th className="px-3 py-2">Acciones</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(users ?? []).map((u) => (
              <tr key={u.id} className="hover:bg-slate-50">
                <td className="px-3 py-2 font-medium">{u.display_name}</td>
                <td className="px-3 py-2 text-xs">{u.home_district ?? '—'}</td>
                <td className="px-3 py-2 text-right font-semibold text-primary">{u.points}</td>
                <td className="px-3 py-2 text-right text-xs">{u.reports_count}</td>
                <td className="px-3 py-2 text-right text-xs">{u.verified_reports_count}</td>
                <td className="px-3 py-2 text-xs">{u.role}</td>
                <td className="px-3 py-2">
                  {u.is_banned ? (
                    <span className="rounded bg-red-100 px-2 py-0.5 text-xs text-red-700">
                      Baneado
                    </span>
                  ) : (
                    <span className="rounded bg-green-100 px-2 py-0.5 text-xs text-green-700">
                      Activo
                    </span>
                  )}
                </td>
                <td className="px-3 py-2 text-xs text-ink-muted">{formatDate(u.created_at)}</td>
                <td className="px-3 py-2">
                  <UserActions userId={u.id} role={u.role} banned={u.is_banned} />
                </td>
              </tr>
            ))}
            {(users ?? []).length === 0 && (
              <tr>
                <td colSpan={9} className="px-3 py-12 text-center text-ink-muted">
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
