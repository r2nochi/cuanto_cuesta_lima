-- =============================================================================
-- Funciones RPC consumibles desde el cliente o scripts
-- =============================================================================

-- -----------------------------------------------------------------------------
-- upsert_district_geom: usado por scripts/load_districts.ts para inyectar
-- el polígono de cada distrito desde un GeoJSON.
-- -----------------------------------------------------------------------------
create or replace function public.upsert_district_geom(p_name text, p_geojson jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.districts (name, geom)
  values (p_name, ST_GeogFromText(ST_AsText(ST_GeomFromGeoJSON(p_geojson::text))))
  on conflict (name) do update set geom = excluded.geom;
end;
$$;

revoke execute on function public.upsert_district_geom(text, jsonb) from anon, authenticated;

-- -----------------------------------------------------------------------------
-- create_price_report: encapsula la creación del reporte + place opcional.
-- El cliente envía coordenadas como lat/lng; aquí construimos geography.
-- -----------------------------------------------------------------------------
create or replace function public.create_price_report(
  p_product_slug text,
  p_price_soles numeric,
  p_lat double precision,
  p_lng double precision,
  p_photo_url text,
  p_photo_thumbnail_url text,
  p_cloudinary_public_id text,
  p_place_id uuid default null,
  p_new_place_name text default null,
  p_new_place_type text default null,
  p_observed_at timestamptz default null
)
returns uuid
language plpgsql
security invoker
set search_path = public
as $$
declare
  final_place_id uuid := p_place_id;
  new_report_id uuid;
begin
  -- Si el usuario reporta un lugar nuevo, lo creamos
  if final_place_id is null and p_new_place_name is not null and p_new_place_type is not null then
    insert into public.places (name, place_type, location, created_by)
    values (
      p_new_place_name,
      p_new_place_type,
      ST_GeogFromText(format('SRID=4326;POINT(%s %s)', p_lng, p_lat)),
      auth.uid()
    )
    returning id into final_place_id;
  end if;

  insert into public.price_reports (
    reporter_id, source, product_slug, place_id, price_soles, location,
    photo_url, photo_thumbnail_url, cloudinary_public_id, observed_at
  ) values (
    auth.uid(),
    'user',
    p_product_slug,
    final_place_id,
    p_price_soles,
    ST_GeogFromText(format('SRID=4326;POINT(%s %s)', p_lng, p_lat)),
    p_photo_url,
    p_photo_thumbnail_url,
    p_cloudinary_public_id,
    coalesce(p_observed_at, now())
  )
  returning id into new_report_id;

  return new_report_id;
end;
$$;

grant execute on function public.create_price_report(
  text, numeric, double precision, double precision, text, text, text, uuid, text, text, timestamptz
) to authenticated;

-- -----------------------------------------------------------------------------
-- nearest_places: lugares cercanos a un punto, ordenados por distancia.
-- Usado en el flujo de "reportar" para sugerir lugares ya catalogados.
-- -----------------------------------------------------------------------------
create or replace function public.nearest_places(
  p_lat double precision,
  p_lng double precision,
  p_radius_meters int default 150,
  p_limit int default 10
)
returns table (
  id uuid,
  name text,
  place_type text,
  chain_slug text,
  address_text text,
  district text,
  distance_meters double precision
)
language sql
stable
security invoker
set search_path = public
as $$
  select
    p.id,
    p.name,
    p.place_type,
    p.chain_slug,
    p.address_text,
    p.district,
    ST_Distance(p.location, ST_GeogFromText(format('SRID=4326;POINT(%s %s)', p_lng, p_lat))) as distance_meters
  from public.places p
  where ST_DWithin(
    p.location,
    ST_GeogFromText(format('SRID=4326;POINT(%s %s)', p_lng, p_lat)),
    p_radius_meters
  )
  order by p.location <-> ST_GeogFromText(format('SRID=4326;POINT(%s %s)', p_lng, p_lat))
  limit p_limit;
$$;

grant execute on function public.nearest_places(double precision, double precision, int, int)
to anon, authenticated;

-- -----------------------------------------------------------------------------
-- basket_total_for_user: calcula el costo total de la canasta de un usuario,
-- usando la mediana 7d de su distrito (fallback a mediana Lima).
-- -----------------------------------------------------------------------------
create or replace function public.basket_total_for_user(
  p_user_id uuid default auth.uid()
)
returns table (
  product_slug text,
  median_price numeric,
  source text
)
language sql
stable
security invoker
set search_path = public
as $$
  with user_info as (
    select home_district from public.profiles where id = p_user_id
  ),
  basket as (
    select product_slug from public.user_baskets where user_id = p_user_id
  )
  select
    b.product_slug,
    coalesce(local.median_price, lima.median_price) as median_price,
    case when local.median_price is not null then 'district' else 'lima' end as source
  from basket b
  left join public.price_medians_7d local
    on local.product_slug = b.product_slug
    and local.district = (select home_district from user_info)
  left join public.price_medians_lima_7d lima
    on lima.product_slug = b.product_slug;
$$;

grant execute on function public.basket_total_for_user(uuid) to authenticated;
