import { newContext } from '../lib/browser';
import { jitter } from '../lib/delay';
import { logger } from '../lib/logger';
import type { Adapter, AdapterContext, RawPrice } from '../types';

/** Metro (metro.pe). */
export const metroAdapter: Adapter = {
  chain: 'metro',
  baseUrl: 'https://www.metro.pe',

  async *scrape(ctx: AdapterContext): AsyncIterable<RawPrice> {
    const context = await newContext(ctx.userAgent);
    const page = await context.newPage();

    const categories = ['/abarrotes', '/frescos', '/lacteos-y-huevos', '/bebidas'];

    for (const cat of categories) {
      const url = `${metroAdapter.baseUrl}${cat}`;
      logger.info({ chain: 'metro', url }, 'Visitando categoría');

      try {
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30_000 });
        await jitter(ctx.minDelayMs, ctx.maxDelayMs);

        const items = await page.$$eval('[class*="product-card"]', (cards) =>
          cards.map((c) => {
            const name = c.querySelector('[class*="product-name"]')?.textContent?.trim();
            const priceText = c
              .querySelector('[class*="price"]')
              ?.textContent?.replace(/[^\d.,]/g, '')
              .replace(',', '.');
            return { name, priceText };
          }),
        );

        for (const item of items) {
          if (!item.name || !item.priceText) continue;
          const price = Number(item.priceText);
          if (!Number.isFinite(price) || price <= 0) continue;
          yield { product_name_raw: item.name, price };
        }
      } catch (err) {
        logger.warn({ err, url }, 'Error en categoría — continuando');
      }
    }

    await context.close();
  },
};
