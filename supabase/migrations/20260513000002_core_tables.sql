-- =============================================================================
-- Cuánto Cuesta Lima — Tablas core
-- =============================================================================

-- -----------------------------------------------------------------------------
-- profiles: extiende auth.users
-- -----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  phone text,
  home_district text,
  points int not null default 0,
  reports_count int not null default 0,
  verified_reports_count int not null default 0,
  is_banned boolean not null default false,
  role text not null default 'citizen' check (role in ('citizen', 'moderator', 'admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index profiles_role_idx on public.profiles (role) where role <> 'citizen';
create index profiles_district_idx on public.profiles (home_district);

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

-- Auto-creación de perfil al registrarse un usuario en auth.users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name, phone)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data ->> 'display_name',
      split_part(coalesce(new.email, 'usuario'), '@', 1)
    ),
    new.phone
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- -----------------------------------------------------------------------------
-- Catálogo de productos (cerrado, gestionado por admin)
-- -----------------------------------------------------------------------------
create table public.product_categories (
  slug text primary key,
  label_es text not null,
  icon text,
  display_order int not null default 0,
  active boolean not null default true
);

create table public.products (
  slug text primary key,
  category_slug text not null references public.product_categories(slug) on update cascade,
  label_es text not null,
  unit text not null check (unit in ('kg', 'und', 'lt', 'gal', 'm3', 'pasaje', 'menu')),
  icon text,
  display_order int not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create index products_category_idx on public.products (category_slug) where active = true;
create index products_label_trgm_idx on public.products using gin (label_es gin_trgm_ops);

-- -----------------------------------------------------------------------------
-- Distritos de Lima Metropolitana
-- -----------------------------------------------------------------------------
create table public.districts (
  id serial primary key,
  name text unique not null,
  geom geography(MultiPolygon, 4326),
  population int,
  created_at timestamptz not null default now()
);

create index districts_geom_gix on public.districts using gist (geom);

-- -----------------------------------------------------------------------------
-- Lugares: mercados, supermercados, bodegas, grifos
-- -----------------------------------------------------------------------------
create table public.places (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  place_type text not null check (
    place_type in ('mercado', 'supermercado', 'bodega', 'grifo', 'minimarket', 'ambulante', 'otro')
  ),
  chain_slug text, -- 'plaza_vea','tottus','metro','wong','vivanda', null si no es cadena
  location geography(Point, 4326) not null,
  address_text text,
  district text references public.districts(name) on update cascade,
  is_sponsored boolean not null default false,
  sponsor_until date,
  created_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index places_location_gix on public.places using gist (location);
create index places_district_idx on public.places (district);
create index places_chain_idx on public.places (chain_slug) where chain_slug is not null;
create index places_sponsored_idx on public.places (is_sponsored, sponsor_until) where is_sponsored = true;
create index places_name_trgm_idx on public.places using gin (name gin_trgm_ops);

create trigger places_set_updated_at
before update on public.places
for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Reportes de precio (la tabla central)
-- -----------------------------------------------------------------------------
create table public.price_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references public.profiles(id) on delete set null,
  source text not null default 'user' check (source in ('user', 'scraper', 'seed')),
  scraper_chain text,
  product_slug text not null references public.products(slug) on update cascade,
  place_id uuid references public.places(id) on delete set null,
  price_soles numeric(10, 2) not null check (price_soles > 0 and price_soles < 100000),
  location geography(Point, 4326) not null,
  district text references public.districts(name) on update cascade,
  photo_url text,
  photo_thumbnail_url text,
  cloudinary_public_id text,
  observed_at timestamptz not null default now(),
  status text not null default 'verified' check (
    status in ('verified', 'pending_verification', 'rejected')
  ),
  rejection_reason text,
  corroborations int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  -- Reportes de usuario requieren foto; scraper/seed pueden no tenerla
  constraint user_reports_require_photo check (
    source <> 'user' or (photo_url is not null and photo_thumbnail_url is not null)
  ),
  -- Scraper requiere identificar la cadena
  constraint scraper_reports_require_chain check (
    source <> 'scraper' or scraper_chain is not null
  )
);

create index price_reports_loc_gix on public.price_reports using gist (location);
create index price_reports_product_observed_idx
  on public.price_reports (product_slug, observed_at desc);
create index price_reports_district_product_idx
  on public.price_reports (district, product_slug);
create index price_reports_status_idx on public.price_reports (status);
create index price_reports_reporter_idx on public.price_reports (reporter_id) where reporter_id is not null;
create index price_reports_place_idx on public.price_reports (place_id) where place_id is not null;
create index price_reports_source_idx on public.price_reports (source);

create trigger price_reports_set_updated_at
before update on public.price_reports
for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- Corroboraciones de reportes
-- -----------------------------------------------------------------------------
create table public.report_corroborations (
  report_id uuid not null references public.price_reports(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (report_id, user_id)
);

create index report_corroborations_user_idx on public.report_corroborations (user_id);

-- -----------------------------------------------------------------------------
-- Canasta personal del usuario
-- -----------------------------------------------------------------------------
create table public.user_baskets (
  user_id uuid not null references public.profiles(id) on delete cascade,
  product_slug text not null references public.products(slug) on update cascade,
  added_at timestamptz not null default now(),
  primary key (user_id, product_slug)
);

-- -----------------------------------------------------------------------------
-- Audit log de acciones admin
-- -----------------------------------------------------------------------------
create table public.admin_actions (
  id bigserial primary key,
  admin_id uuid references public.profiles(id) on delete set null,
  action text not null,
  target_table text,
  target_id text,
  payload jsonb,
  created_at timestamptz not null default now()
);

create index admin_actions_admin_idx on public.admin_actions (admin_id, created_at desc);
create index admin_actions_target_idx on public.admin_actions (target_table, target_id);

-- -----------------------------------------------------------------------------
-- Cache de geocoding inverso (para evitar spam a Nominatim)
-- -----------------------------------------------------------------------------
create table public.geocoding_cache (
  lat_round numeric(8, 5) not null,
  lng_round numeric(8, 5) not null,
  address_text text,
  district text,
  raw_response jsonb,
  cached_at timestamptz not null default now(),
  primary key (lat_round, lng_round)
);
