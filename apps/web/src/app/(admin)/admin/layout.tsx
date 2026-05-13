import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createSupabaseServerClient } from '@/lib/supabase-server';

export const dynamic = 'force-dynamic';

export const metadata = { title: 'Panel admin' };

const NAV = [
  { href: '/admin', label: 'Resumen', icon: '📊' },
  { href: '/admin/moderacion', label: 'Moderación', icon: '🛡️' },
  { href: '/admin/reportes', label: 'Reportes', icon: '📋' },
  { href: '/admin/productos', label: 'Productos', icon: '🛒' },
  { href: '/admin/lugares', label: 'Lugares', icon: '📍' },
  { href: '/admin/usuarios', label: 'Usuarios', icon: '👤' },
  { href: '/admin/exportar', label: 'Exportar', icon: '⬇️' },
] as const;

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect('/login?next=/admin');

  const { data: profile } = await supabase
    .from('profiles')
    .select('role,is_banned,display_name')
    .eq('id', user.id)
    .maybeSingle();

  if (!profile || profile.is_banned || (profile.role !== 'admin' && profile.role !== 'moderator')) {
    redirect('/');
  }

  return (
    <div className="-mx-6 -mt-8 grid min-h-[calc(100vh-65px-65px)] grid-cols-[220px_1fr]">
      <aside className="border-r border-slate-200 bg-white px-4 py-6">
        <div className="mb-6 px-2">
          <div className="text-xs uppercase text-ink-muted">Admin</div>
          <div className="font-semibold">{profile.display_name}</div>
          <div className="text-xs text-ink-muted">{profile.role}</div>
        </div>
        <nav className="flex flex-col gap-1">
          {NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-slate-100"
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>
      </aside>
      <section className="bg-slate-50 px-8 py-6">{children}</section>
    </div>
  );
}
