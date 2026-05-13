-- =============================================================================
-- Triggers de lógica de negocio
-- =============================================================================

-- -----------------------------------------------------------------------------
-- assign_district: detecta el distrito por punto-en-polígono
-- (corre BEFORE INSERT/UPDATE en price_reports y places)
-- -----------------------------------------------------------------------------
create or replace function public.assign_district()
returns trigger
language plpgsql
as $$
declare
  detected text;
begin
  if new.location is null then
    return new;
  end if;

  select d.name into detected
  from public.districts d
  where d.geom is not null
    and ST_Contains(d.geom::geometry, new.location::geometry)
  limit 1;

  -- Si no hay match (GeoJSON aún no cargado o punto fuera de Lima), no
  -- bloqueamos la inserción — dejamos district nulo.
  new.district := detected;
  return new;
end;
$$;

create trigger price_reports_assign_district
before insert or update of location on public.price_reports
for each row execute function public.assign_district();

create trigger places_assign_district
before insert or update of location on public.places
for each row execute function public.assign_district();

-- -----------------------------------------------------------------------------
-- auto_verify_or_pend: detecta outliers contra la mediana 7d y los pone
-- en estado 'pending_verification'
-- -----------------------------------------------------------------------------
create or replace function public.auto_verify_or_pend()
returns trigger
language plpgsql
as $$
declare
  median_price numeric;
  sample_size int;
  deviation numeric;
  min_sample constant int := 5;
  threshold constant numeric := 0.4;
begin
  -- Solo aplica a inserts; updates de estado los maneja el admin
  if tg_op <> 'INSERT' then
    return new;
  end if;

  -- Source 'seed' siempre entra verified
  if new.source = 'seed' then
    new.status := 'verified';
    return new;
  end if;

  -- Necesitamos distrito para comparar contra la mediana distrital
  if new.district is null then
    new.status := case when new.source = 'user' then 'pending_verification' else 'verified' end;
    return new;
  end if;

  select pm.median_price, pm.sample_size
    into median_price, sample_size
  from public.price_medians_7d pm
  where pm.product_slug = new.product_slug
    and pm.district = new.district;

  if median_price is null or sample_size < min_sample then
    -- Sin muestra suficiente, confiamos en el reporte
    new.status := 'verified';
    return new;
  end if;

  deviation := abs(new.price_soles - median_price) / median_price;

  if deviation > threshold then
    new.status := 'pending_verification';
  else
    new.status := 'verified';
  end if;

  return new;
end;
$$;

create trigger price_reports_auto_verify
before insert on public.price_reports
for each row execute function public.auto_verify_or_pend();

-- -----------------------------------------------------------------------------
-- force_source_for_users: garantiza que un usuario autenticado no pueda
-- inyectar source='scraper' o source='seed' desde el cliente
-- -----------------------------------------------------------------------------
create or replace function public.force_user_source()
returns trigger
language plpgsql
as $$
begin
  -- Si la inserción viene con un JWT de usuario (no service role),
  -- forzamos source='user'.
  if (auth.role() = 'authenticated' and auth.uid() is not null) then
    new.source := 'user';
    new.scraper_chain := null;
    if new.reporter_id is null then
      new.reporter_id := auth.uid();
    elsif new.reporter_id <> auth.uid() then
      raise exception 'reporter_id debe coincidir con el usuario autenticado';
    end if;
  end if;

  return new;
end;
$$;

create trigger price_reports_force_user_source
before insert on public.price_reports
for each row execute function public.force_user_source();

-- -----------------------------------------------------------------------------
-- update_profile_stats: mantiene puntos y contadores del reportante
-- -----------------------------------------------------------------------------
create or replace function public.update_profile_stats()
returns trigger
language plpgsql
as $$
begin
  -- INSERT con reporter
  if tg_op = 'INSERT' and new.reporter_id is not null then
    update public.profiles
    set
      reports_count = reports_count + 1,
      verified_reports_count = verified_reports_count
        + case when new.status = 'verified' then 1 else 0 end,
      points = points
        + 1
        + case when new.status = 'verified' then 3 else 0 end
    where id = new.reporter_id;
    return new;
  end if;

  -- UPDATE de status sobre un reporte con reporter
  if tg_op = 'UPDATE' and old.status <> new.status and new.reporter_id is not null then
    if old.status <> 'verified' and new.status = 'verified' then
      update public.profiles
      set verified_reports_count = verified_reports_count + 1,
          points = points + 3
      where id = new.reporter_id;
    elsif old.status = 'verified' and new.status <> 'verified' then
      update public.profiles
      set verified_reports_count = greatest(verified_reports_count - 1, 0),
          points = greatest(points - 3, 0)
      where id = new.reporter_id;
    end if;
  end if;

  return new;
end;
$$;

create trigger price_reports_update_stats_insert
after insert on public.price_reports
for each row execute function public.update_profile_stats();

create trigger price_reports_update_stats_update
after update of status on public.price_reports
for each row execute function public.update_profile_stats();

-- -----------------------------------------------------------------------------
-- bump_corroborations: cada vez que alguien corrobora, suma al contador del
-- reporte y otorga puntos al reportante al llegar a 2 corroboraciones
-- -----------------------------------------------------------------------------
create or replace function public.bump_corroborations()
returns trigger
language plpgsql
as $$
declare
  new_count int;
  rid uuid;
begin
  if tg_op = 'INSERT' then
    update public.price_reports
    set corroborations = corroborations + 1
    where id = new.report_id
    returning corroborations, reporter_id into new_count, rid;

    if new_count = 2 and rid is not null then
      update public.profiles set points = points + 5 where id = rid;
    end if;
    return new;
  end if;

  if tg_op = 'DELETE' then
    update public.price_reports
    set corroborations = greatest(corroborations - 1, 0)
    where id = old.report_id;
    return old;
  end if;

  return null;
end;
$$;

create trigger corroborations_bump
after insert or delete on public.report_corroborations
for each row execute function public.bump_corroborations();

-- -----------------------------------------------------------------------------
-- audit_admin_action: log automático al cambiar status de un reporte
-- -----------------------------------------------------------------------------
create or replace function public.audit_status_change()
returns trigger
language plpgsql
as $$
begin
  if old.status is distinct from new.status then
    insert into public.admin_actions (admin_id, action, target_table, target_id, payload)
    values (
      auth.uid(),
      'status_change',
      'price_reports',
      new.id::text,
      jsonb_build_object(
        'from', old.status,
        'to', new.status,
        'reason', new.rejection_reason
      )
    );
  end if;
  return new;
end;
$$;

create trigger price_reports_audit_status
after update of status on public.price_reports
for each row execute function public.audit_status_change();
