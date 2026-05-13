/**
 * reverse-geocode
 *
 * Recibe { lat, lng } y retorna { address_text, district }.
 *
 * - Cachea en `geocoding_cache` con lat/lng redondeados a 5 decimales (~1m).
 * - Usa Nominatim (OSM) respetando User-Agent identificable.
 * - Cache vence a 30 días (limpieza vía pg_cron en otra migración).
 */
import { corsHeaders, handleCorsPreflight } from '../_shared/cors.ts';
import { getServiceClient, requireUser } from '../_shared/auth.ts';

type NominatimResponse = {
  address?: {
    suburb?: string;
    neighbourhood?: string;
    city_district?: string;
    quarter?: string;
    road?: string;
    house_number?: string;
    postcode?: string;
  };
  display_name?: string;
};

Deno.serve(async (req) => {
  const cors = handleCorsPreflight(req);
  if (cors) return cors;

  try {
    await requireUser(req);

    const { lat, lng } = (await req.json()) as { lat?: number; lng?: number };
    if (typeof lat !== 'number' || typeof lng !== 'number') {
      return new Response(JSON.stringify({ error: 'lat y lng requeridos' }), {
        status: 400,
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      });
    }

    const latRound = Number(lat.toFixed(5));
    const lngRound = Number(lng.toFixed(5));

    const service = getServiceClient();

    // 1) Buscar en cache
    const { data: cached } = await service
      .from('geocoding_cache')
      .select('address_text,district,cached_at')
      .eq('lat_round', latRound)
      .eq('lng_round', lngRound)
      .maybeSingle();

    if (cached) {
      const ageDays = (Date.now() - new Date(cached.cached_at).getTime()) / 86_400_000;
      if (ageDays < 30) {
        return new Response(
          JSON.stringify({
            address_text: cached.address_text,
            district: cached.district,
            cached: true,
          }),
          { status: 200, headers: { 'Content-Type': 'application/json', ...corsHeaders } },
        );
      }
    }

    // 2) Llamar a Nominatim
    const userAgent =
      Deno.env.get('NOMINATIM_USER_AGENT') ??
      'CuantoCuestaLima/1.0 (contacto@cuantocuesta.pe)';
    const nominatimUrl = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1&accept-language=es`;

    const res = await fetch(nominatimUrl, {
      headers: { 'User-Agent': userAgent, Accept: 'application/json' },
    });
    if (!res.ok) {
      return new Response(JSON.stringify({ error: `Nominatim ${res.status}` }), {
        status: 502,
        headers: { 'Content-Type': 'application/json', ...corsHeaders },
      });
    }
    const body = (await res.json()) as NominatimResponse;

    const address =
      body.address?.road && body.address?.house_number
        ? `${body.address.road} ${body.address.house_number}`
        : body.address?.road ?? body.display_name ?? null;

    const district =
      body.address?.suburb ??
      body.address?.neighbourhood ??
      body.address?.city_district ??
      body.address?.quarter ??
      null;

    // 3) Guardar en cache (upsert)
    await service.from('geocoding_cache').upsert(
      {
        lat_round: latRound,
        lng_round: lngRound,
        address_text: address,
        district,
        raw_response: body as unknown as Record<string, unknown>,
        cached_at: new Date().toISOString(),
      },
      { onConflict: 'lat_round,lng_round' },
    );

    return new Response(
      JSON.stringify({ address_text: address, district, cached: false }),
      { status: 200, headers: { 'Content-Type': 'application/json', ...corsHeaders } },
    );
  } catch (err) {
    if (err instanceof Response) return err;
    const message = err instanceof Error ? err.message : 'Error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
    });
  }
});
