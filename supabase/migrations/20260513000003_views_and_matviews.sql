-- =============================================================================
-- Vista pública (oculta reporter_id) + materializadas de medianas y tendencias
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Vista pública con geometría desempaquetada y datos del lugar
-- (NUNCA expone reporter_id — clave para el modelo de anonimato del feed)
-- -----------------------------------------------------------------------------
create view public.public_price_points
with (security_invoker = false) as
select
  pr.id,
  pr.product_slug,
  pr.price_soles,
  pr.district,
  pr.source,
  pr.scraper_chain,
  pr.observed_at,
  pr.photo_thumbnail_url,
  pr.corroborations,
  ST_Y(pr.location::geometry) as lat,
  ST_X(pr.location::geometry) as lng,
  pl.id as place_id,
  pl.name as place_name,
  pl.place_type,
  pl.chain_slug,
  pl.is_sponsored
from public.price_reports pr
left join public.places pl on pl.id = pr.place_id
where pr.status = 'verified'
  and pr.observed_at >= now() - interval '14 days';

-- -----------------------------------------------------------------------------
-- Mediana móvil 7 días por producto × distrito
-- -----------------------------------------------------------------------------
create materialized view public.price_medians_7d as
select
  product_slug,
  district,
  percentile_cont(0.5) within group (order by price_soles) as median_price,
  count(*)::int as sample_size,
  min(price_soles) as min_price,
  max(price_soles) as max_price,
  now() as computed_at
from public.price_reports
where status = 'verified'
  and district is not null
  and observed_at >= now() - interval '7 days'
group by product_slug, district;

create unique index price_medians_7d_pk
  on public.price_medians_7d (product_slug, district);

-- -----------------------------------------------------------------------------
-- Mediana móvil 7 días agregada Lima Metropolitana
-- -----------------------------------------------------------------------------
create materialized view public.price_medians_lima_7d as
select
  product_slug,
  percentile_cont(0.5) within group (order by price_soles) as median_price,
  count(*)::int as sample_size,
  min(price_soles) as min_price,
  max(price_soles) as max_price,
  now() as computed_at
from public.price_reports
where status = 'verified'
  and observed_at >= now() - interval '7 days'
group by product_slug;

create unique index price_medians_lima_7d_pk
  on public.price_medians_lima_7d (product_slug);

-- -----------------------------------------------------------------------------
-- Tendencias semanales últimos 90 días (para gráficos)
-- -----------------------------------------------------------------------------
create materialized view public.price_trends_weekly as
select
  product_slug,
  district,
  date_trunc('week', observed_at) as week,
  percentile_cont(0.5) within group (order by price_soles) as median_price,
  count(*)::int as sample_size
from public.price_reports
where status = 'verified'
  and district is not null
  and observed_at >= now() - interval '90 days'
group by product_slug, district, date_trunc('week', observed_at);

create unique index price_trends_weekly_pk
  on public.price_trends_weekly (product_slug, district, week);

create index price_trends_weekly_product_idx
  on public.price_trends_weekly (product_slug, week desc);

-- -----------------------------------------------------------------------------
-- Cobertura por distrito (último 7d) — útil para admin dashboard
-- -----------------------------------------------------------------------------
create materialized view public.coverage_by_district_7d as
select
  district,
  count(*)::int as reports_count,
  count(distinct product_slug)::int as unique_products,
  count(*) filter (where source = 'user')::int as user_reports,
  count(*) filter (where source = 'scraper')::int as scraper_reports
from public.price_reports
where status = 'verified'
  and district is not null
  and observed_at >= now() - interval '7 days'
group by district;

create unique index coverage_by_district_7d_pk
  on public.coverage_by_district_7d (district);

-- -----------------------------------------------------------------------------
-- Helper: refresca todas las matviews
-- -----------------------------------------------------------------------------
create or replace function public.refresh_price_matviews()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  refresh materialized view concurrently public.price_medians_7d;
  refresh materialized view concurrently public.price_medians_lima_7d;
  refresh materialized view concurrently public.price_trends_weekly;
  refresh materialized view concurrently public.coverage_by_district_7d;
end;
$$;
