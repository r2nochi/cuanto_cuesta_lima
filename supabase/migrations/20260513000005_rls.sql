-- =============================================================================
-- Row Level Security — políticas estrictas
-- =============================================================================

-- Helpers que evalúan rol del usuario actual
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role = 'admin' and is_banned = false
  );
$$;

create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('admin', 'moderator') and is_banned = false
  );
$$;

create or replace function public.is_active_user()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles where id = auth.uid() and is_banned = false
  );
$$;

-- Habilitamos RLS en todas las tablas relevantes
alter table public.profiles enable row level security;
alter table public.product_categories enable row level security;
alter table public.products enable row level security;
alter table public.places enable row level security;
alter table public.districts enable row level security;
alter table public.price_reports enable row level security;
alter table public.report_corroborations enable row level security;
alter table public.user_baskets enable row level security;
alter table public.admin_actions enable row level security;
alter table public.geocoding_cache enable row level security;

-- -----------------------------------------------------------------------------
-- profiles
-- -----------------------------------------------------------------------------
create policy "profiles self select"
on public.profiles for select
to authenticated
using (id = auth.uid() or public.is_staff());

create policy "profiles self update"
on public.profiles for update
to authenticated
using (id = auth.uid())
with check (
  id = auth.uid()
  -- Un usuario no puede cambiarse el rol ni el ban ni sus stats
  and role = (select role from public.profiles where id = auth.uid())
  and is_banned = (select is_banned from public.profiles where id = auth.uid())
  and points = (select points from public.profiles where id = auth.uid())
  and reports_count = (select reports_count from public.profiles where id = auth.uid())
  and verified_reports_count = (
    select verified_reports_count from public.profiles where id = auth.uid()
  )
);

create policy "profiles admin update"
on public.profiles for update
to authenticated
using (public.is_staff())
with check (public.is_staff());

-- -----------------------------------------------------------------------------
-- product_categories y products: lectura pública, escritura admin
-- -----------------------------------------------------------------------------
create policy "categories public read"
on public.product_categories for select
to anon, authenticated
using (true);

create policy "categories admin write"
on public.product_categories for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

create policy "products public read"
on public.products for select
to anon, authenticated
using (true);

create policy "products admin write"
on public.products for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- districts: lectura pública, escritura admin
-- -----------------------------------------------------------------------------
create policy "districts public read"
on public.districts for select
to anon, authenticated
using (true);

create policy "districts admin write"
on public.districts for all
to authenticated
using (public.is_admin())
with check (public.is_admin());

-- -----------------------------------------------------------------------------
-- places: lectura pública, insert por usuario activo, update por staff
-- -----------------------------------------------------------------------------
create policy "places public read"
on public.places for select
to anon, authenticated
using (true);

create policy "places user insert"
on public.places for insert
to authenticated
with check (public.is_active_user());

create policy "places staff update"
on public.places for update
to authenticated
using (public.is_staff())
with check (public.is_staff());

create policy "places admin delete"
on public.places for delete
to authenticated
using (public.is_admin());

-- -----------------------------------------------------------------------------
-- price_reports:
--   SELECT público de 'verified'; el reportante también ve sus 'pending'/'rejected'
--   INSERT por usuario activo; service_role bypassa todo (para scraper)
--   UPDATE solo staff
-- -----------------------------------------------------------------------------
create policy "reports public verified read"
on public.price_reports for select
to anon, authenticated
using (status = 'verified');

create policy "reports owner read"
on public.price_reports for select
to authenticated
using (reporter_id = auth.uid());

create policy "reports staff read all"
on public.price_reports for select
to authenticated
using (public.is_staff());

create policy "reports user insert"
on public.price_reports for insert
to authenticated
with check (
  public.is_active_user()
  -- El trigger force_user_source ya fuerza source='user' y reporter_id,
  -- pero defendemos en profundidad acá.
  and source = 'user'
  and (reporter_id is null or reporter_id = auth.uid())
);

create policy "reports staff update"
on public.price_reports for update
to authenticated
using (public.is_staff())
with check (public.is_staff());

create policy "reports admin delete"
on public.price_reports for delete
to authenticated
using (public.is_admin());

-- -----------------------------------------------------------------------------
-- report_corroborations: usuario gestiona las propias
-- -----------------------------------------------------------------------------
create policy "corroborations public read"
on public.report_corroborations for select
to anon, authenticated
using (true);

create policy "corroborations self insert"
on public.report_corroborations for insert
to authenticated
with check (user_id = auth.uid() and public.is_active_user());

create policy "corroborations self delete"
on public.report_corroborations for delete
to authenticated
using (user_id = auth.uid());

-- -----------------------------------------------------------------------------
-- user_baskets: solo dueño
-- -----------------------------------------------------------------------------
create policy "baskets self all"
on public.user_baskets for all
to authenticated
using (user_id = auth.uid())
with check (user_id = auth.uid() and public.is_active_user());

-- -----------------------------------------------------------------------------
-- admin_actions: solo staff
-- -----------------------------------------------------------------------------
create policy "admin_actions staff read"
on public.admin_actions for select
to authenticated
using (public.is_staff());

create policy "admin_actions staff insert"
on public.admin_actions for insert
to authenticated
with check (public.is_staff());

-- -----------------------------------------------------------------------------
-- geocoding_cache: lectura para autenticados (lo consumen edge functions con
-- service role en realidad), escritura solo service role (sin policy = denegado)
-- -----------------------------------------------------------------------------
create policy "geocoding read"
on public.geocoding_cache for select
to authenticated
using (true);

-- -----------------------------------------------------------------------------
-- Grants para la VIEW pública
-- -----------------------------------------------------------------------------
grant select on public.public_price_points to anon, authenticated;
grant select on public.price_medians_7d to anon, authenticated;
grant select on public.price_medians_lima_7d to anon, authenticated;
grant select on public.price_trends_weekly to anon, authenticated;
grant select on public.coverage_by_district_7d to authenticated;
