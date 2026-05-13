import { newContext } from '../lib/browser';
import { jitter } from '../lib/delay';
import { logger } from '../lib/logger';
import type { Adapter, AdapterContext, RawPrice } from '../types';

/**
 * PlazaVea (plazavea.com.pe) — adaptador.
 *
 * El sitio sirve catálogo con paginación. Los selectores aquí son del HTML
 * observado al momento de escribir esto; pueden cambiar. Antes de habilitar
 * en producción, ejecuta `pnpm run:once plaza_vea --dry-run` y verifica que
 * los items que salen son los esperados.
 */
export const plazaVeaAdapter: Adapter = {
  chain: 'plaza_vea',
  baseUrl: 'https://www.plazavea.com.pe',

  async *scrape(ctx: AdapterContext): AsyncIterable<RawPrice> {
    const context = await newContext(ctx.userAgent);
    const page = await context.newPage();

    // Categorías de su tienda online — ajustar a las que cubren nuestros productos
    const categoryUrls = [
      '/abarrotes',
      '/carnes-pescados',
      '/frutas-verduras',
      '/lacteos-y-huevos',
      '/panaderia-y-pasteleria',
      '/bebidas',
    ];

    for (const slug of categoryUrls) {
      const url = `${plazaVeaAdapter.baseUrl}${slug}`;
      logger.info({ chain: 'plaza_vea', url }, 'Visitando categoría');

      try {
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30_000 });
        await jitter(ctx.minDelayMs, ctx.maxDelayMs);

        // TODO: Selectores aproximados. Inspeccionar el DOM real antes de habilitar.
        const items = await page.$$eval(
          '[data-testid="product-card"]',
          (cards) =>
            cards.map((c) => {
              const name = c.querySelector('[data-testid="product-name"]')?.textContent?.trim();
              const priceText = c
                .querySelector('[data-testid="product-price"]')
                ?.textContent?.replace(/[^\d.,]/g, '')
                .replace(',', '.');
              const href = c.querySelector('a')?.getAttribute('href') ?? undefined;
              return { name, priceText, href };
            }),
        );

        for (const item of items) {
          if (!item.name || !item.priceText) continue;
          const price = Number(item.priceText);
          if (!Number.isFinite(price) || price <= 0) continue;
          yield {
            product_name_raw: item.name,
            price,
            url: item.href ? `${plazaVeaAdapter.baseUrl}${item.href}` : undefined,
            external_id: item.href ?? undefined,
          };
        }
      } catch (err) {
        logger.warn({ err, url }, 'Error en categoría — continuando');
      }
    }

    await context.close();
  },
};
