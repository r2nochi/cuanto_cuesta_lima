import { plazaVeaAdapter } from './adapters/plazaVea';
import { tottusAdapter } from './adapters/tottus';
import { metroAdapter } from './adapters/metro';
import { wongAdapter } from './adapters/wong';
import { vivandaAdapter } from './adapters/vivanda';
import { closeBrowser } from './lib/browser';
import { logger } from './lib/logger';
import { normalizeProductName } from './lib/normalize';
import { robotsAllows } from './lib/robots';
import { getRepresentativePlace, supabase } from './lib/supabase';
import type { Adapter, AdapterContext, AdapterResult, ChainSlug } from './types';

const ALL_ADAPTERS: Record<ChainSlug, Adapter> = {
  plaza_vea: plazaVeaAdapter,
  tottus: tottusAdapter,
  metro: metroAdapter,
  wong: wongAdapter,
  vivanda: vivandaAdapter,
};

export function getEnabledChains(): ChainSlug[] {
  const raw = process.env.ENABLED_CHAINS ?? 'plaza_vea,tottus,metro,wong,vivanda';
  const valid = new Set<ChainSlug>(Object.keys(ALL_ADAPTERS) as ChainSlug[]);
  return raw
    .split(',')
    .map((s) => s.trim() as ChainSlug)
    .filter((s) => valid.has(s));
}

export async function runChain(
  chain: ChainSlug,
  options: { dryRun?: boolean } = {},
): Promise<AdapterResult> {
  const adapter = ALL_ADAPTERS[chain];
  if (!adapter) throw new Error(`Adaptador desconocido: ${chain}`);

  const userAgent =
    process.env.SCRAPER_USER_AGENT ??
    'CuantoCuestaBot/1.0 (+https://cuantocuesta.pe/bot)';
  const minDelayMs = Number(process.env.MIN_DELAY_MS ?? '2000');
  const maxDelayMs = Number(process.env.MAX_DELAY_MS ?? '4000');

  const result: AdapterResult = {
    chain,
    startedAt: new Date().toISOString(),
    finishedAt: '',
    itemsFound: 0,
    itemsSaved: 0,
    itemsSkippedNoMapping: 0,
    itemsSkippedDuplicate: 0,
    errors: [],
  };

  // 1) Verificar robots.txt
  const allowed = await robotsAllows(adapter.baseUrl, userAgent, '/');
  if (!allowed) {
    logger.warn({ chain }, 'robots.txt prohíbe — saltando esta cadena');
    result.errors.push('robots.txt disallow');
    result.finishedAt = new Date().toISOString();
    return result;
  }

  // 2) Lugar representativo donde adjudicar los reportes
  const place = await getRepresentativePlace(chain);
  if (!place) {
    logger.warn({ chain }, 'No hay place representativo en BD — saltando');
    result.errors.push('no representative place');
    result.finishedAt = new Date().toISOString();
    return result;
  }

  const ctx: AdapterContext = {
    chain,
    userAgent,
    minDelayMs,
    maxDelayMs,
  };

  const seenExternalIds = new Set<string>();
  const observedAt = new Date().toISOString();

  try {
    for await (const item of adapter.scrape(ctx)) {
      result.itemsFound++;

      // Deduplicar por external_id en la misma corrida
      if (item.external_id) {
        if (seenExternalIds.has(item.external_id)) {
          result.itemsSkippedDuplicate++;
          continue;
        }
        seenExternalIds.add(item.external_id);
      }

      // Mapear nombre crudo a product_slug del catálogo
      const productSlug = normalizeProductName(item.product_name_raw);
      if (!productSlug) {
        result.itemsSkippedNoMapping++;
        continue;
      }

      if (options.dryRun) {
        logger.info({ chain, raw: item.product_name_raw, slug: productSlug, price: item.price }, 'DRY-RUN');
        result.itemsSaved++;
        continue;
      }

      // INSERT en price_reports con source=scraper
      const { error } = await supabase.from('price_reports').insert({
        source: 'scraper',
        scraper_chain: chain,
        product_slug: productSlug,
        place_id: place.id,
        price_soles: item.price,
        location: `POINT(${place.lng} ${place.lat})`,
        observed_at: observedAt,
      });

      if (error) {
        result.errors.push(`${productSlug}: ${error.message}`);
      } else {
        result.itemsSaved++;
      }
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Error desconocido';
    logger.error({ chain, err }, 'Adaptador falló');
    result.errors.push(message);
  }

  result.finishedAt = new Date().toISOString();
  logger.info({ summary: result }, 'Corrida finalizada');
  return result;
}

export async function runAll(options: { dryRun?: boolean } = {}): Promise<AdapterResult[]> {
  const chains = getEnabledChains();
  const results: AdapterResult[] = [];
  for (const chain of chains) {
    const result = await runChain(chain, options);
    results.push(result);
  }
  await closeBrowser();
  return results;
}
