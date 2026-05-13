import Link from 'next/link';
import { redirect } from 'next/navigation';
import { formatSoles, getProduct } from '@cuanto/shared';
import { createSupabaseServerClient } from '@/lib/supabase-server';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Mi canasta' };

export default async function CanastaPage() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login?next=/canasta');
  }

  const [profileRes, basketRes] = await Promise.all([
    supabase
      .from('profiles')
      .select('display_name,home_district,points,reports_count,verified_reports_count')
      .eq('id', user.id)
      .maybeSingle(),
    supabase.rpc('basket_total_for_user'),
  ]);

  const profile = profileRes.data;
  const basket = basketRes.data ?? [];
  const total = basket.reduce((sum, b) => sum + (b.median_price ?? 0), 0);

  return (
    <div className="flex flex-col gap-6">
      <header>
        <h1 className="text-3xl font-bold">Hola, {profile?.display_name ?? 'amigo'}</h1>
        <p className="text-ink-muted">
          {profile?.home_district
            ? `Precios en ${profile.home_district}`
            : 'Configura tu distrito en la app móvil'}
        </p>
      </header>

      <section className="card bg-bg text-white">
        <p className="text-sm text-slate-300">Tu canasta esta semana</p>
        <p className="mt-2 text-5xl font-bold">{formatSoles(total)}</p>
        <p className="mt-1 text-sm text-slate-400">{basket.length} productos elegidos</p>
      </section>

      {basket.length === 0 ? (
        <div className="card text-center text-ink-muted">
          Tu canasta está vacía. Configúrala desde la app móvil.
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {basket.map((row) => {
            const p = getProduct(row.product_slug);
            if (!p) return null;
            return (
              <li key={row.product_slug}>
                <Link
                  href={`/producto/${row.product_slug}`}
                  className="card flex items-center gap-4 p-4 transition hover:border-primary"
                >
                  <span className="text-3xl">{p.icon ?? '🛒'}</span>
                  <div className="flex-1">
                    <div className="font-semibold">{p.label_es}</div>
                    <div className="text-xs text-ink-muted">por {p.unit}</div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold text-primary">
                      {row.median_price ? formatSoles(row.median_price) : 'Sin datos'}
                    </div>
                    {row.source === 'lima' && row.median_price != null && (
                      <div className="text-[10px] uppercase text-ink-muted">media Lima</div>
                    )}
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      <section className="grid grid-cols-3 gap-3">
        <Stat label="Puntos" value={profile?.points ?? 0} />
        <Stat label="Reportes" value={profile?.reports_count ?? 0} />
        <Stat label="Verificados" value={profile?.verified_reports_count ?? 0} />
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="card text-center">
      <div className="text-3xl font-bold text-primary">{value}</div>
      <div className="text-xs uppercase text-ink-muted">{label}</div>
    </div>
  );
}
