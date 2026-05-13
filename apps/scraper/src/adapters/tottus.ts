import { newContext } from '../lib/browser';
import { jitter } from '../lib/delay';
import { logger } from '../lib/logger';
import type { Adapter, AdapterContext, RawPrice } from '../types';

/** Tottus (tottus.com.pe). Mismo patrón que plaza_vea. */
export const tottusAdapter: Adapter = {
  chain: 'tottus',
  baseUrl: 'https://www.tottus.com.pe',

  async *scrape(ctx: AdapterContext): AsyncIterable<RawPrice> {
    const context = await newContext(ctx.userAgent);
    const page = await context.newPage();

    const categories = [
      '/tottus-pe/lista/CATG14001/Abarrotes',
      '/tottus-pe/lista/CATG14014/Carnes-Pescados-y-Mariscos',
      '/tottus-pe/lista/CATG14013/Frutas-y-Verduras',
      '/tottus-pe/lista/CATG14005/Lacteos-y-Huevos',
      '/tottus-pe/lista/CATG14002/Bebidas',
    ];

    for (const cat of categories) {
      const url = `${tottusAdapter.baseUrl}${cat}`;
      logger.info({ chain: 'tottus', url }, 'Visitando categoría');

      try {
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30_000 });
        await jitter(ctx.minDelayMs, ctx.maxDelayMs);

        const items = await page.$$eval('article[class*="pod"]', (cards) =>
          cards.map((c) => {
            const name = c.querySelector('[class*="pod-subTitle"]')?.textContent?.trim();
            const priceText = c
              .querySelector('[class*="price"] [class*="copy"]')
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
            url: item.href ?? undefined,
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
