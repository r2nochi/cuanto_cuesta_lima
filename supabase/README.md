# Supabase — esquema y migraciones

## Migraciones (orden de aplicación)

| Archivo | Qué crea |
|---|---|
| `20260513000001_extensions.sql` | uuid-ossp, pgcrypto, pg_trgm, postgis, pg_cron + helper `set_updated_at` |
| `20260513000002_core_tables.sql` | profiles · product_categories · products · districts · places · price_reports · report_corroborations · user_baskets · admin_actions · geocoding_cache |
| `20260513000003_views_and_matviews.sql` | view `public_price_points` (oculta `reporter_id`) + materializadas de medianas 7d y tendencias 90d |
| `20260513000004_triggers.sql` | assign_district · auto_verify_or_pend (outliers >40%) · force_user_source · update_profile_stats · bump_corroborations · audit_status_change |
| `20260513000005_rls.sql` | Row Level Security estricta + helpers `is_admin`, `is_staff`, `is_active_user` |
| `20260513000006_cron.sql` | pg_cron: refresh matviews cada hora, limpieza cache geocoding diaria |
| `20260513000007_helpers.sql` | RPC: `create_price_report`, `nearest_places`, `basket_total_for_user`, `upsert_district_geom` |

## Aplicar las migraciones

### Local (requiere Docker + Supabase CLI)

```bash
supabase start         # arranca Postgres + Auth + Studio
supabase db reset      # aplica migrations + seed.sql
pnpm tsx scripts/seed_catalog.ts   # carga catálogo desde JSON
# (opcional) carga GeoJSON de Lima si lo tienes en data/lima_districts.geojson
pnpm tsx scripts/load_districts.ts
```

### Remoto (proyecto en Supabase Cloud)

```bash
supabase link --project-ref <ref>
supabase db push       # envía las migrations al remoto
SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... pnpm tsx scripts/seed_catalog.ts
```

## Modelo de anonimato (importante)

- La columna `price_reports.reporter_id` **nunca debe ser leída** por el feed público.
- La vista `public_price_points` está marcada con `security_invoker = false` y excluye `reporter_id`.
- La RLS de `price_reports` permite SELECT público solo de reportes `status='verified'`, pero los clientes deben consultar `public_price_points` para mapas/feeds, no la tabla directamente.

## Auto-moderación de outliers

El trigger `auto_verify_or_pend` ejecuta antes de cada INSERT en `price_reports`:

1. Si `source='seed'` → `verified`.
2. Si no hay distrito asignado → reportes de usuario van a `pending_verification`.
3. Si hay mediana 7d con muestra ≥ 5 y la desviación supera **40%** → `pending_verification`.
4. Caso contrario → `verified`.

El admin revisa la cola en `/admin/moderacion`.

## Refresco de matviews

`pg_cron` corre `public.refresh_price_matviews()` cada hora en el minuto 5. En local sin pg_cron puedes hacer `select public.refresh_price_matviews();` manualmente o configurar un trigger después de cada N inserts si tu plan no incluye pg_cron.
