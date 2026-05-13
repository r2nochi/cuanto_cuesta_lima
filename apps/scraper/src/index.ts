import http from 'node:http';
import cron from 'node-cron';
import { logger } from './lib/logger';
import { runAll } from './runner';

const PORT = Number(process.env.PORT ?? '8080');
const RUN_HOUR_LIMA = Number(process.env.RUN_HOUR_LIMA ?? '5');

let isRunning = false;
let lastRunAt: string | null = null;
let lastRunSummary: unknown = null;

async function runOnce() {
  if (isRunning) {
    logger.warn('Ya hay una corrida en curso — saltando');
    return;
  }
  isRunning = true;
  try {
    const results = await runAll();
    lastRunAt = new Date().toISOString();
    lastRunSummary = results;
  } catch (err) {
    logger.error({ err }, 'Corrida falló');
  } finally {
    isRunning = false;
  }
}

// Cron en hora Lima (UTC-5). node-cron interpreta el TZ del proceso, así que
// si el contenedor está en UTC, RUN_HOUR_LIMA=5 corresponde a 10:00 UTC.
const cronUtcHour = (RUN_HOUR_LIMA + 5) % 24;
const cronExpr = `0 ${cronUtcHour} * * *`;

cron.schedule(cronExpr, () => {
  logger.info({ cronExpr }, 'Trigger diario');
  void runOnce();
});

logger.info({ cronExpr, runHourLima: RUN_HOUR_LIMA }, 'Scraper iniciado');

// Healthcheck HTTP para Railway/Fly
const server = http.createServer((req, res) => {
  if (req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(
      JSON.stringify({
        status: 'ok',
        running: isRunning,
        lastRunAt,
        lastRunSummary,
      }),
    );
  } else if (req.url === '/run' && req.method === 'POST') {
    // Endpoint interno protegido por header simple. En producción, usa un secret real.
    if (req.headers['x-internal-secret'] !== process.env.INTERNAL_TRIGGER_SECRET) {
      res.writeHead(401);
      res.end();
      return;
    }
    void runOnce();
    res.writeHead(202, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ accepted: true }));
  } else {
    res.writeHead(404);
    res.end();
  }
});

server.listen(PORT, () => {
  logger.info({ port: PORT }, 'Healthcheck HTTP listo');
});

// Graceful shutdown
const shutdown = async (signal: string) => {
  logger.info({ signal }, 'Shutting down');
  server.close();
  process.exit(0);
};
process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));
