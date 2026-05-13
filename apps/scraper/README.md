# @cuanto/scraper

Scraper diario de precios públicos de supermercados online en Lima.

## Política de scraping

- **Respeta `robots.txt`** antes de cada corrida. Si una cadena lo prohíbe, se desactiva automáticamente y se loguea.
- **Rate limiting** estricto: 1 request cada 2–4 segundos por dominio (configurable con `MIN_DELAY_MS`/`MAX_DELAY_MS`).
- **User-Agent identificable** con email de contacto en `SCRAPER_USER_AGENT`.
- Solo se accede a datos **públicos** (precios visibles en la web sin login). No se hace bypass de captchas, autenticación ni evasión.
- Si una plataforma envía cease & desist, esa cadena se desactiva inmediatamente removiéndola de `ENABLED_CHAINS`.

## Estructura

```
src/
├── index.ts                # Cron orchestrator + healthcheck HTTP
├── cli.ts                  # Entrypoint para corridas manuales
├── runner.ts               # Lógica de orquestación reusable
├── types.ts
├── adapters/
│   ├── plazaVea.ts
│   ├── tottus.ts
│   ├── metro.ts
│   ├── wong.ts
│   └── vivanda.ts
└── lib/
    ├── browser.ts          # Playwright launcher (caching)
    ├── delay.ts            # sleep/jitter para rate-limit
    ├── logger.ts           # pino
    ├── normalize.ts        # raw name → product_slug (heurística)
    ├── robots.ts           # parser de robots.txt
    └── supabase.ts         # cliente service-role
```

## Setup local

```bash
cp .env.example .env
pnpm install
pnpm playwright install chromium
pnpm dev                   # arranca cron interno + healthcheck en :8080
pnpm run:once plaza_vea --dry-run   # prueba una cadena sin escribir BD
pnpm run:once              # corre todas las cadenas habilitadas
```

## Adaptadores: estado realista

Los selectores CSS de cada adaptador son **placeholders aproximados**. Cada sitio cambia su HTML cada pocos meses. Antes de habilitar un adaptador en producción:

1. Corre `pnpm run:once <chain> --dry-run`.
2. Revisa los logs — si `items_found` es 0 o `items_skipped_no_mapping` es muy alto, los selectores necesitan tuning.
3. Inspecciona el DOM real en DevTools del sitio.
4. Actualiza los selectores del adaptador.
5. Re-prueba con dry-run antes de quitar el flag.

Esta es ingeniería honesta — meter selectores ciegos sin verificar es propenso a errores.

## Deploy

### Fly.io (recomendado)

```bash
fly launch --no-deploy
fly secrets set \
  SUPABASE_URL=... \
  SUPABASE_SERVICE_ROLE_KEY=... \
  SCRAPER_USER_AGENT="CuantoCuestaBot/1.0 (+https://cuantocuesta.pe/bot)" \
  SCRAPER_CONTACT_EMAIL=contacto@cuantocuesta.pe \
  INTERNAL_TRIGGER_SECRET=$(openssl rand -hex 32)
fly deploy
```

### Railway

```bash
railway init
railway up
# luego en el dashboard, agrega las mismas env vars
```

### Healthcheck y trigger manual

- `GET /health` retorna `{ status, running, lastRunAt, lastRunSummary }`.
- `POST /run` con header `x-internal-secret: <INTERNAL_TRIGGER_SECRET>` dispara una corrida manual.

## Cron

Diario a las **5:00 hora Lima (UTC-5)** = 10:00 UTC. Configurable con `RUN_HOUR_LIMA`.
