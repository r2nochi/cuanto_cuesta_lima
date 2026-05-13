-- =============================================================================
-- Tests RLS críticos
--
-- Cómo correr (contra DB local de Supabase):
--   supabase db reset
--   pnpm tsx scripts/seed_catalog.ts
--   psql "$(supabase status --output env | grep DB_URL | cut -d= -f2-)" \
--        -f supabase/tests/rls.test.sql
--
-- Cada test usa SAVEPOINT/ROLLBACK para no contaminar la BD.
-- =============================================================================

\set ON_ERROR_STOP on
\set VERBOSITY terse

\echo '=== Test 1: Usuario anónimo no puede ver reportes con status pending_verification ==='
begin;
  -- Simulamos JWT de auth anónimo (postgrest configura request.jwt.claims)
  set local role anon;
  do $$
  declare
    cnt int;
  begin
    select count(*) into cnt from price_reports where status = 'pending_verification';
    if cnt > 0 then
      raise exception 'FALLA: anon ve % reportes pending', cnt;
    end if;
  end$$;
  \echo 'OK'
rollback;

\echo '=== Test 2: La VIEW public_price_points no expone reporter_id ==='
begin;
  do $$
  declare
    has_col boolean;
  begin
    select exists (
      select 1 from information_schema.columns
      where table_schema = 'public'
        and table_name = 'public_price_points'
        and column_name = 'reporter_id'
    ) into has_col;
    if has_col then
      raise exception 'FALLA: public_price_points expone reporter_id';
    end if;
  end$$;
  \echo 'OK'
rollback;

\echo '=== Test 3: trigger auto_verify_or_pend marca outlier como pending ==='
begin;
  -- Setup: insertar reportes que generen una mediana de ~10
  -- Usamos service role (default) para bypassar RLS
  insert into auth.users (id, email) values
    ('00000000-0000-0000-0000-000000000001', 'test1@example.com');
  insert into profiles (id, display_name) values
    ('00000000-0000-0000-0000-000000000001', 'Test User');

  -- Seed 6 reportes con precio ~10
  insert into price_reports (
    reporter_id, source, product_slug, price_soles, location, status
  )
  select
    '00000000-0000-0000-0000-000000000001',
    'seed',
    'pollo_entero_kg',
    10 + (random() - 0.5),
    ST_GeogFromText('SRID=4326;POINT(-77.0428 -12.0464)'),
    'verified'
  from generate_series(1, 6);

  refresh materialized view price_medians_7d;

  -- Insertar uno con desviación >40% (precio = 20)
  insert into price_reports (
    reporter_id, source, product_slug, price_soles, location
  ) values (
    '00000000-0000-0000-0000-000000000001',
    'user',
    'pollo_entero_kg',
    20,
    ST_GeogFromText('SRID=4326;POINT(-77.0428 -12.0464)')
  );

  do $$
  declare
    last_status text;
  begin
    select status into last_status
    from price_reports
    where price_soles = 20
    order by created_at desc
    limit 1;
    if last_status <> 'pending_verification' then
      raise exception 'FALLA: outlier debería estar pending_verification pero está en %', last_status;
    end if;
  end$$;
  \echo 'OK'
rollback;

\echo '=== Test 4: is_admin() retorna false para usuario citizen ==='
begin;
  do $$
  declare
    fake_user_id uuid := gen_random_uuid();
  begin
    perform set_config('request.jwt.claims', json_build_object('sub', fake_user_id::text)::text, true);
    if is_admin() then
      raise exception 'FALLA: is_admin() debería ser false para citizen';
    end if;
  end$$;
  \echo 'OK'
rollback;

\echo ''
\echo '=== Todos los tests pasaron ==='
