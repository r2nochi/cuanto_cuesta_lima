# @cuanto/scraper

Scraper diario de precios públicos de supermercados online en Lima.

## Política de scraping

- **Respeta `robots.txt`** antes de cada corrida. Si una cadena lo prohíbe, se desactiva automáticamente.
- **Rate limiting** estricto: 1 request cada 2-4 segundos por dominio.
- **User-Agent identificable** con email de contacto.
- Si una plataforma envía un cease & desist, esa cadena se desactiva inmediatamente vía `ENABLED_CHAINS`.

Solo se accede a datos **públicos** (precios visibles en la web sin login). No se hace bypass de captchas, autenticación ni scraping agresivo.

## Setup local

```bash
cp .env.example .env
pnpm install
pnpm playwright install chromium
pnpm dev               # arranca cron interno
pnpm run:once -- plaza_vea   # corre una cadena específica
```

## Deploy

Recomendado: **Railway** o **Fly.io** con cron interno (node-cron). El servicio es stateless excepto por la cola interna de productos no mapeados.

Estructura prevista (se construye en fase 8 del MASTER_PROMPT):

```
src/
├── index.ts                # cron orchestrator
├── cli.ts                  # entrypoint para corridas manuales
├── adapters/
│   ├── plazaVea.ts
│   ├── tottus.ts
│   ├── metro.ts
│   ├── wong.ts
│   └── vivanda.ts
└── lib/
    ├── browser.ts
    ├── normalize.ts        # raw name → product_slug
    ├── robots.ts
    └── supabase.ts
```
