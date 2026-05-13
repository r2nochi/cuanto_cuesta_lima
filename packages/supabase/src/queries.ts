import type { LimaDistrict } from '@cuanto/shared';
import type { Tables, TableInsert, Views, RpcReturns } from './database.types';
import type { createBrowserClient } from './browser';

/**
 * Tipo del cliente Supabase derivado de nuestro wrapper. Usa ReturnType para
 * evitar incompatibilidades de generics entre versiones de supabase-js / ssr.
 * Todos los wrappers (browser/server/mobile) retornan la misma forma.
 */
export type Client = ReturnType<typeof createBrowserClient>;

// =============================================================================
// PRODUCTOS Y CATÁLOGO
// =============================================================================

export async function getProducts(client: Client) {
  return client
    .from('products')
    .select('slug,category_slug,label_es,unit,icon,display_order')
    .eq('active', true)
    .order('display_order');
}

export async function getProductCategories(client: Client) {
  return client
    .from('product_categories')
    .select('slug,label_es,icon,display_order')
    .eq('active', true)
    .order('display_order');
}

// =============================================================================
// PRECIOS Y MEDIANAS
// =============================================================================

export async function getLimaMedian(client: Client, productSlug: string) {
  return client
    .from('price_medians_lima_7d')
    .select('median_price,sample_size,min_price,max_price,computed_at')
    .eq('product_slug', productSlug)
    .maybeSingle();
}

export async function getDistrictMedian(
  client: Client,
  productSlug: string,
  district: LimaDistrict,
) {
  return client
    .from('price_medians_7d')
    .select('median_price,sample_size,min_price,max_price,computed_at')
    .eq('product_slug', productSlug)
    .eq('district', district)
    .maybeSingle();
}

export async function getAllDistrictMedians(client: Client, productSlug: string) {
  return client
    .from('price_medians_7d')
    .select('district,median_price,sample_size')
    .eq('product_slug', productSlug)
    .order('median_price');
}

export async function getWeeklyTrend(
  client: Client,
  productSlug: string,
  district?: LimaDistrict,
) {
  let q = client
    .from('price_trends_weekly')
    .select('product_slug,district,week,median_price,sample_size')
    .eq('product_slug', productSlug)
    .order('week', { ascending: true });
  if (district) q = q.eq('district', district);
  return q;
}

// =============================================================================
// MAPA DE PRECIOS
// =============================================================================

export type MapPointFilters = {
  productSlug?: string;
  district?: LimaDistrict;
  source?: 'user' | 'scraper';
  daysBack?: number; // default 14 — la view ya filtra a 14d, este es upper bound
  bbox?: { minLat: number; maxLat: number; minLng: number; maxLng: number };
  limit?: number;
};

export async function getMapPoints(client: Client, filters: MapPointFilters = {}) {
  let q = client
    .from('public_price_points')
    .select(
      'id,product_slug,price_soles,district,source,scraper_chain,observed_at,photo_thumbnail_url,corroborations,lat,lng,place_id,place_name,place_type,chain_slug,is_sponsored',
    );

  if (filters.productSlug) q = q.eq('product_slug', filters.productSlug);
  if (filters.district) q = q.eq('district', filters.district);
  if (filters.source) q = q.eq('source', filters.source);

  if (filters.daysBack && filters.daysBack < 14) {
    const since = new Date(Date.now() - filters.daysBack * 86_400_000).toISOString();
    q = q.gte('observed_at', since);
  }

  if (filters.bbox) {
    q = q
      .gte('lat', filters.bbox.minLat)
      .lte('lat', filters.bbox.maxLat)
      .gte('lng', filters.bbox.minLng)
      .lte('lng', filters.bbox.maxLng);
  }

  q = q.order('observed_at', { ascending: false }).limit(filters.limit ?? 2000);
  return q;
}

// =============================================================================
// CREACIÓN DE REPORTES
// =============================================================================

export type CreateReportInput = {
  productSlug: string;
  priceSoles: number;
  lat: number;
  lng: number;
  photoUrl: string;
  photoThumbnailUrl: string;
  cloudinaryPublicId: string;
  placeId?: string;
  newPlace?: { name: string; type: string };
  observedAt?: string;
};

export async function createPriceReport(client: Client, input: CreateReportInput) {
  return client.rpc('create_price_report', {
    p_product_slug: input.productSlug,
    p_price_soles: input.priceSoles,
    p_lat: input.lat,
    p_lng: input.lng,
    p_photo_url: input.photoUrl,
    p_photo_thumbnail_url: input.photoThumbnailUrl,
    p_cloudinary_public_id: input.cloudinaryPublicId,
    p_place_id: input.placeId ?? null,
    p_new_place_name: input.newPlace?.name ?? null,
    p_new_place_type: input.newPlace?.type ?? null,
    p_observed_at: input.observedAt ?? null,
  });
}

// =============================================================================
// LUGARES
// =============================================================================

export async function getNearestPlaces(
  client: Client,
  lat: number,
  lng: number,
  radiusMeters = 150,
  limit = 10,
) {
  return client.rpc('nearest_places', {
    p_lat: lat,
    p_lng: lng,
    p_radius_meters: radiusMeters,
    p_limit: limit,
  });
}

export async function searchPlacesByName(client: Client, query: string, limit = 10) {
  return client
    .from('places')
    .select('id,name,place_type,chain_slug,district,address_text')
    .ilike('name', `%${query}%`)
    .limit(limit);
}

export async function getPlace(client: Client, placeId: string) {
  return client
    .from('places')
    .select('id,name,place_type,chain_slug,district,address_text,is_sponsored')
    .eq('id', placeId)
    .maybeSingle();
}

export async function getReportsAtPlace(client: Client, placeId: string, daysBack = 14) {
  const since = new Date(Date.now() - daysBack * 86_400_000).toISOString();
  return client
    .from('public_price_points')
    .select('id,product_slug,price_soles,observed_at,corroborations,source')
    .eq('place_id', placeId)
    .gte('observed_at', since)
    .order('observed_at', { ascending: false });
}

// =============================================================================
// CORROBORACIONES
// =============================================================================

export async function corroborate(client: Client, reportId: string, userId: string) {
  return client
    .from('report_corroborations')
    .insert({ report_id: reportId, user_id: userId })
    .select()
    .maybeSingle();
}

export async function uncorroborate(client: Client, reportId: string, userId: string) {
  return client
    .from('report_corroborations')
    .delete()
    .eq('report_id', reportId)
    .eq('user_id', userId);
}

export async function getMyCorroboration(client: Client, reportId: string, userId: string) {
  return client
    .from('report_corroborations')
    .select('report_id')
    .eq('report_id', reportId)
    .eq('user_id', userId)
    .maybeSingle();
}

// =============================================================================
// CANASTA PERSONAL
// =============================================================================

export async function getBasket(client: Client, userId: string) {
  return client
    .from('user_baskets')
    .select('product_slug,added_at')
    .eq('user_id', userId)
    .order('added_at');
}

export async function setBasket(client: Client, userId: string, productSlugs: string[]) {
  // Estrategia simple: borra todo y reinsert. Para 5-40 items es trivial.
  const del = await client.from('user_baskets').delete().eq('user_id', userId);
  if (del.error) return del;
  if (productSlugs.length === 0) return del;

  const rows: TableInsert<'user_baskets'>[] = productSlugs.map((slug) => ({
    user_id: userId,
    product_slug: slug,
  }));
  return client.from('user_baskets').insert(rows);
}

export async function getBasketTotal(client: Client, userId?: string) {
  return client.rpc('basket_total_for_user', userId ? { p_user_id: userId } : {});
}

// =============================================================================
// PERFIL Y SESIÓN
// =============================================================================

export async function getMyProfile(client: Client, userId: string) {
  return client
    .from('profiles')
    .select(
      'id,display_name,phone,home_district,points,reports_count,verified_reports_count,role,is_banned,created_at',
    )
    .eq('id', userId)
    .maybeSingle();
}

export async function updateMyProfile(
  client: Client,
  userId: string,
  patch: { display_name?: string; phone?: string | null; home_district?: string | null },
) {
  return client.from('profiles').update(patch).eq('id', userId).select().maybeSingle();
}

export async function getMyReports(client: Client, userId: string, limit = 50) {
  return client
    .from('price_reports')
    .select(
      'id,product_slug,price_soles,district,status,observed_at,photo_thumbnail_url,corroborations,place_id',
    )
    .eq('reporter_id', userId)
    .order('observed_at', { ascending: false })
    .limit(limit);
}

// =============================================================================
// ADMIN
// =============================================================================

export async function getPendingReports(client: Client, limit = 100) {
  return client
    .from('price_reports')
    .select(
      'id,reporter_id,product_slug,price_soles,district,observed_at,photo_url,place_id,scraper_chain',
    )
    .eq('status', 'pending_verification')
    .order('observed_at', { ascending: false })
    .limit(limit);
}

export async function setReportStatus(
  client: Client,
  reportId: string,
  status: 'verified' | 'rejected',
  rejectionReason?: string,
) {
  return client
    .from('price_reports')
    .update({ status, rejection_reason: rejectionReason ?? null })
    .eq('id', reportId)
    .select()
    .maybeSingle();
}

export async function getCoverage(client: Client) {
  return client
    .from('coverage_by_district_7d')
    .select('district,reports_count,unique_products,user_reports,scraper_reports')
    .order('reports_count', { ascending: false });
}

// =============================================================================
// EXPORTS AUXILIARES PARA TIPOS DE CONSUMIDORES
// =============================================================================

export type ProfileRow = Tables<'profiles'>;
export type PriceReportRow = Tables<'price_reports'>;
export type PlaceRow = Tables<'places'>;
export type PublicPricePoint = Views<'public_price_points'>;
export type PriceMedianDistrict = Views<'price_medians_7d'>;
export type PriceMedianLima = Views<'price_medians_lima_7d'>;
export type PriceTrendWeekly = Views<'price_trends_weekly'>;
export type CoverageRow = Views<'coverage_by_district_7d'>;
export type NearestPlaceRow = RpcReturns<'nearest_places'>[number];
export type BasketTotalRow = RpcReturns<'basket_total_for_user'>[number];
