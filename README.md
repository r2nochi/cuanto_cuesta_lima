# Cuánto Cuesta Lima

Plataforma cívica de precios reales de productos básicos en Lima Metropolitana.

> 📘 **Lectura previa:** [PRD.md](./PRD.md) (qué construimos y por qué) · [MASTER_PROMPT.md](./MASTER_PROMPT.md) (specs técnicas por fase) · [DEPLOY.md](./DEPLOY.md) (paso a paso a producción).

## Estructura del monorepo

```
publica/
├── apps/
│   ├── mobile/          # Expo (Android/iOS)
│   ├── web/             # Next.js 15 (portal público + admin)
│   └── scraper/         # Node + Playwright (cron diario)
├── packages/
│   ├── shared/          # zod schemas, catálogo, constantes
│   ├── supabase/        # cliente tipado, helpers de consulta
│   └── ui/              # componentes compartidos
├── supabase/
│   ├── migrations/      # 7 SQL versionados (extensiones, tablas, RLS, etc.)
│   ├── seed.sql         # distritos + lugares emblemáticos
│   └── functions/       # 3 edge functions Deno
├── scripts/             # seed_catalog.ts, load_districts.ts
└── data/                # product_catalog.json (80 productos) + GeoJSON Lima
```

## Requisitos

- Node.js >= 20.10
- pnpm 9.x (`npm i -g pnpm`)
- Supabase CLI (`npm i -g supabase`)
- Docker Desktop (solo si vas a correr Supabase local)
- EAS CLI (`npm i -g eas-cli`) para builds Android
- Flyctl o Railway CLI para el scraper

## Setup local

```bash
# 1. Instala dependencias
pnpm install

# 2. Copia env templates
cp .env.example .env
cp apps/web/.env.example apps/web/.env.local
cp apps/mobile/.env.example apps/mobile/.env.local
cp apps/scraper/.env.example apps/scraper/.env

# 3. Llena los valores (Supabase, Cloudinary, etc.)

# 4. Aplica migraciones a tu proyecto Supabase
supabase link --project-ref <ref>
supabase db push

# 5. Carga el catálogo
pnpm tsx scripts/seed_catalog.ts

# 6. Levanta todo en dev
pnpm dev
```

## Scripts útiles

| Comando | Qué hace |
|---|---|
| `pnpm dev` | Levanta todas las apps en dev |
| `pnpm build` | Build de producción del monorepo |
| `pnpm lint` | ESLint en todos los paquetes |
| `pnpm typecheck` | Type checking sin emitir |
| `pnpm test` | Tests unitarios |
| `pnpm format` | Prettier |

## Checklist de variables de entorno

| Sistema | Archivo / config | Variables clave |
|---|---|---|
| **Supabase** | dashboard secrets | `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `NOMINATIM_USER_AGENT` |
| **Vercel (web)** | project env vars | `NEXT_PUBLIC_SUPABASE_*`, `SUPABASE_SERVICE_ROLE_KEY`, `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME`, `NEXT_PUBLIC_MAPLIBRE_STYLE_URL`, `NEXT_PUBLIC_SITE_URL` |
| **EAS (móvil)** | EAS Secrets | `EXPO_PUBLIC_SUPABASE_*`, `EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME`, `EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_KEY`, `EXPO_PUBLIC_API_BASE`, `EXPO_PUBLIC_ADMOB_*` (opcional) |
| **Fly.io (scraper)** | fly secrets | `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SCRAPER_USER_AGENT`, `SCRAPER_CONTACT_EMAIL`, `ENABLED_CHAINS`, `INTERNAL_TRIGGER_SECRET` |

Detalles completos en [DEPLOY.md](./DEPLOY.md).

## Deploy

- **Web (apps/web)** → Vercel, automático en `main`.
- **Móvil (apps/mobile)** → EAS Build + Google Play Console.
- **Scraper (apps/scraper)** → Fly.io o Railway con cron interno.
- **Backend** → Supabase managed.

Paso a paso completo en [DEPLOY.md](./DEPLOY.md).

## Stack rápido

- **Móvil:** Expo SDK 52 + Expo Router + TypeScript + react-native-maps + react-native-google-mobile-ads (apagado por flag).
- **Web:** Next.js 15 App Router + Tailwind + @supabase/ssr + MapLibre + deck.gl + Recharts.
- **Backend:** Supabase (Postgres + PostGIS + Auth + Storage + Realtime + Edge Functions Deno + pg_cron).
- **Imágenes:** Cloudinary (signed uploads).
- **Scraper:** Node + Playwright + node-cron, en imagen oficial de Playwright.

## Licencia

Pendiente. Propietario hasta nuevo aviso.
