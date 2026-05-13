# PRD — Cuánto Cuesta Lima

> Documento vivo de producto. Léelo antes de hacer cambios significativos. Sirve como contexto persistente para sesiones futuras de Claude Code.

## Visión

Plataforma cívica donde los limeños reportan y consultan precios reales de productos básicos (alimentos, combustibles, gas, pasajes, menús) en mercados, bodegas, supermercados y grifos de Lima Metropolitana. Resuelve un dolor universal: nadie sabe cuánto se encareció esta semana su canasta hasta que va a comprar.

## Audiencia y casos de uso

- **Ciudadano (móvil + web):** consulta el costo de su canasta personal, ve el mapa de precios por producto, encuentra dónde está más barato, opcionalmente reporta precios para ganar puntos.
- **Admin / operador (web):** modera reportes sospechosos, gestiona el catálogo y los lugares, genera el reporte mensual público de inflación callejera, gestiona patrocinios.

## Principios

1. **Consumir es el valor, reportar es opcional.** La home muestra utilidad desde el día 0 gracias al scraper.
2. **Catálogo cerrado.** ~80 productos definidos en `data/product_catalog.json`. Sin texto libre = sin caos de moderación.
3. **Mediana móvil 7 días** por producto+distrito, no promedio. Resistente al fraude.
4. **Auto-flag de outliers.** Reportes con desviación > 40% vs. la mediana entran a cola de moderación.
5. **Solo Lima Metropolitana en MVP.** 43 distritos. Arquitectura preparada para escalar.

## Stack

- Monorepo pnpm + Turborepo.
- `apps/mobile` — Expo SDK estable, Expo Router, TypeScript.
- `apps/web` — Next.js 15 App Router, Tailwind, shadcn/ui.
- `apps/scraper` — Node + Playwright + node-cron, deploy a Railway/Fly.
- `packages/shared` — zod, catálogo, distritos, formatters.
- `packages/supabase` — cliente tipado, helpers.
- Supabase (Postgres + PostGIS + Auth + Storage + Realtime + Edge Functions + pg_cron).
- Cloudinary (signed uploads).
- MapLibre GL + deck.gl (web); react-native-maps (móvil).

## Monetización

1. **AdMob** wireado pero apagado por flag hasta volumen.
2. **Listings patrocinados** — mercados/bodegas/cadenas pagan por aparecer destacados.
3. **Data B2B** — reporte mensual de inflación callejera vendido a medios, retailers, consultoras.

## Fuera de scope (MVP)

- Comentarios, chat, votos sociales.
- Compras o delivery.
- iOS (solo Android en Play Store al inicio).
- Notificaciones push reales (solo se genera el payload).
- Cobertura fuera del catálogo cerrado.
- Multi-país.

Cualquier feature fuera de este scope va a Fase 2 post-MVP, no se agrega silenciosamente.
