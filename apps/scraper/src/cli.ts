/**
 * CLI para correr el scraper manualmente.
 *
 *   pnpm run:once                       → corre todas las cadenas habilitadas
 *   pnpm run:once plaza_vea             → corre solo una cadena
 *   pnpm run:once plaza_vea --dry-run   → no inserta en BD, solo loguea
 */
import { closeBrowser } from './lib/browser';
import { logger } from './lib/logger';
import { runAll, runChain } from './runner';
import type { ChainSlug } from './types';

async function main() {
  const args = process.argv.slice(2);
  const dryRun = args.includes('--dry-run');
  const chain = args.find((a) => !a.startsWith('--')) as ChainSlug | undefined;

  try {
    if (chain) {
      const result = await runChain(chain, { dryRun });
      logger.info(result, 'Resultado');
    } else {
      const results = await runAll({ dryRun });
      logger.info({ results }, 'Resultados');
    }
  } finally {
    await closeBrowser();
  }
}

main().catch((err) => {
  logger.error({ err }, 'CLI falló');
  process.exit(1);
});
