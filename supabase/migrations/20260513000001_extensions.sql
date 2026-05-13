-- =============================================================================
-- Cuánto Cuesta Lima — Extensiones y helpers base
-- =============================================================================

create extension if not exists "uuid-ossp";
create extension if not exists pgcrypto;
create extension if not exists pg_trgm;
create extension if not exists postgis;

-- pg_cron requiere ser instalada por el superuser en Supabase
-- managed; en local viene habilitada por defecto.
create extension if not exists pg_cron;

-- Helper genérico para actualizar updated_at en triggers
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;
