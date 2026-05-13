-- =============================================================================
-- pg_cron: refresca matviews periódicamente
--
-- pg_cron solo está disponible en la BD `postgres` en Supabase managed; este
-- bloque se autosalta si el schema cron no existe (entornos donde no se puede
-- habilitar la extensión). En ese caso, configura un refresh externo o llama
-- manualmente a refresh_price_matviews().
-- =============================================================================

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.schedule(
      'refresh-price-matviews-hourly',
      '5 * * * *',
      $cron$select public.refresh_price_matviews();$cron$
    );
    perform cron.schedule(
      'cleanup-geocoding-cache',
      '15 3 * * *',
      $cron$delete from public.geocoding_cache where cached_at < now() - interval '30 days';$cron$
    );
  else
    raise notice 'pg_cron no está disponible; configura refresh externo o llama refresh_price_matviews() manualmente';
  end if;
end
$$;
