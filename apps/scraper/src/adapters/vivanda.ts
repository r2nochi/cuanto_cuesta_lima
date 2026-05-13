import { newContext } from '../lib/browser';
import { jitter } from '../lib/delay';
import { logger } from '../lib/logger';
import type { Adapter, AdapterContext, RawPrice } from '../types';

/** Vivanda (vivanda.com.pe). */
export const vivandaAdapter: Adapter = {
  chain: 'vivanda',
  baseUrl: 'https://www.vivanda.com.pe',

  async *scrape(ctx: AdapterContext): AsyncIterable<RawPrice> {
    const context = await newContext(ctx.userAgent);
    const page = await context.newPage();

    const categories = ['/abarrotes', '/frutas-y-verduras', '/lacteos', '/bebidas'];

    for (const cat of categories) {
      const url = `${vivandaAdapter.baseUrl}${cat}`;
      logger.info({ chain: 'vivanda', url }, 'Visitando categoría');

      try {
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30_000 });
        await jitter(ctx.minDelayMs, ctx.maxDelayMs);

        const items = await page.$$eval('[data-testid="product-card"]', (cards) =>
          cards.map((c) => {
            const name = c.querySelector('[data-testid="product-name"]')?.textContent?.trim();
            const priceText = c
              .querySelector('[data-testid="product-price"]')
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
