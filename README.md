# Cuánto Cuesta Lima

Plataforma cívica de precios reales de productos básicos en Lima Metropolitana.

> 📘 **Antes de tocar código**, lee [PRD.md](./PRD.md) y [MASTER_PROMPT.md](./MASTER_PROMPT.md).

## Estructura del monorepo

```
publica/
├── apps/
│   ├── mobile/          # Expo (Android/iOS)
│   ├── web/             # Next.js 15 (portal público + admin)
│   └── scraper/         # Node + Playwright (cron diario)
├── packages/
│   ├── shared/          # zod schemas, catálogo, constantes
│   ├── supabase/        # cliente tipado, helpers
│   └── ui/              # componentes compartidos
├── supabase/
│   ├── migrations/      # SQL versionado
│   ├── seed.sql
│   └── functions/       # edge functions
└── data/                # catálogo de productos, GeoJSON de Lima
```

## Requisitos

- Node.js >= 20.10
- pnpm 9.x (`npm i -g pnpm`)
- Supabase CLI (`npm i -g supabase`)
- EAS CLI (`npm i -g eas-cli`) — solo si vas a buildear móvil
- Vercel CLI (`npm i -g vercel`) — opcional
- Cuenta en Supabase, Cloudinary, Vercel, EAS, MapTiler (o equivalente)

## Setup local

```bash
# 1. Instala dependencias
pnpm install

# 2. Copia los env templates
cp .env.example .env
cp apps/web/.env.example apps/web/.env.local
cp apps/mobile/.env.example apps/mobile/.env.local
cp apps/scraper/.env.example apps/scraper/.env

# 3. Inicia Supabase local
supabase start
supabase db reset   # aplica migrations + seed

# 4. Levanta todo en dev
pnpm dev
```

## Scripts útiles

| Script | Qué hace |
|---|---|
| `pnpm dev` | Levanta todas las apps en modo dev |
| `pnpm build` | Build de producción de todo el monorepo |
| `pnpm lint` | ESLint en todos los paquetes |
| `pnpm typecheck` | Type checking sin emitir |
| `pnpm test` | Tests unitarios |
| `pnpm format` | Prettier sobre todo |

## Deploy

- **Web (apps/web)** → Vercel, automático en `main`.
- **Móvil (apps/mobile)** → EAS Build + Google Play Console.
- **Scraper (apps/scraper)** → Railway o Fly.io con cron.
- **Backend** → Supabase managed.

Detalles paso a paso en cada carpeta de app.
