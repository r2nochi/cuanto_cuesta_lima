# Prompt Maestro — "Cuánto Cuesta Lima"

> App móvil + web para reportar y consultar precios reales de productos básicos en Lima Metropolitana. Pégale este archivo completo a Claude Code en una sesión nueva en la carpeta raíz vacía del repo. Ejecuta por fases. Al terminar cada fase, **detente y pide verificación humana**.

---

## 0. Contexto del producto

**Cuánto Cuesta Lima** resuelve un dolor universal: la inflación callejera. Los limeños no saben si el precio del pollo, gas, papa o pasaje subió esta semana en su zona. La app cruza dos fuentes:

1. **Reportes de usuarios:** foto del precio en bodega/mercado + GPS + producto del catálogo + precio. 15 segundos.
2. **Scraper diario** de supermercados online (Plaza Vea, Tottus, Metro, Wong, Vivanda) para tener cobertura masiva desde el día 1.

**Producto principal NO es subir, es CONSUMIR data:**
- *"Tu canasta esta semana cuesta S/142, +3% vs. semana pasada"*
- *"El pollo en tu zona está S/12.50, en Mercado X está a S/11.20"*
- *"Heatmap de Lima por producto"*
- *"Ranking de mercados/bodegas más baratos"*

**Usuarios:**
- **Ciudadano** (móvil principal + web responsive): home con su canasta personal, mapa por producto, subir precios opcional con gamificación (puntos por reporte verificado, ranking distrital).
- **Admin/operador** (web): cola de moderación, dashboard de cobertura geográfica, exportador de reportes B2B (CSV/PDF mensual), gestión de listings patrocinados.

**Monetización (no implementar toda al inicio, pero arquitectar para):**
- AdMob banners + intersticiales (fase 2).
- **Listings patrocinados**: mercados/bodegas pagan por aparecer destacados como "precio oficial".
- **Data B2B**: reporte mensual de inflación callejera vendido a medios/retailers/consultoras.

**Alcance MVP:** Solo Lima Metropolitana (43 distritos). Catálogo cerrado de ~80 productos.

**Principios:**
- Sin texto libre en productos: catálogo controlado para evitar caos de moderación.
- **Mediana móvil 7 días** por producto+distrito, no promedio (ignora outliers/fraude).
- Reportes que se desvían >40% de la mediana → estado "pendiente verificación" hasta tener 2 corroboraciones o aprobación admin.
- Foto del precio mostrado + GPS validado: ambos obligatorios para usuarios; el scraper marca reportes con `source='scraper'`.

**Stack confirmado:**
- Monorepo con `pnpm` + Turborepo.
- **Móvil:** Expo SDK más reciente estable + Expo Router + TypeScript.
- **Web (público + admin):** Next.js 15 App Router + TypeScript + Tailwind + shadcn/ui.
- **Backend:** Supabase (Postgres + PostGIS + Auth + Storage + Realtime + Edge Functions + pg_cron).
- **Imágenes:** Cloudinary (signed upload, transformaciones auto).
- **Mapas:** MapLibre GL + deck.gl para heatmap web; `react-native-maps` con Google Maps en móvil.
- **Scraper:** servicio separado en `apps/scraper` (Node + Playwright) corriendo en Railway o Fly.io con cron diario.
- **Deploy:** Vercel (web), EAS Build (Android Play Store en MVP), Railway/Fly (scraper).
- **Ads:** AdMob (`react-native-google-mobile-ads`) — wireado pero apagado por flag hasta tener volumen.

---

## 1. Reglas para Claude Code

1. **Trabaja por fases en orden.** Después de cada fase: commit, `pnpm typecheck && pnpm lint && pnpm test`, resumen, y **detente pidiendo verificación**.
2. No inventes versiones. Usa la última estable.
3. Nunca subas `.env*` reales. Solo `.env.example`.
4. TypeScript estricto, ESLint, Prettier. Imports absolutos.
5. Validación con `zod` en cliente y servidor. Schemas en `packages/shared`.
6. UI y mensajes en **español (Perú)**. Moneda: soles peruanos (S/).
7. Si algo es ambiguo, **pregunta antes de codear**.
8. No agregues features fuera del scope MVP (comentarios, votos sociales, chat, delivery, etc.).
9. **Respeta robots.txt y rate limits** en el scraper. Si un sitio prohíbe scraping, márcalo como TODO y reporta al usuario; no fuerces.

---

## 2. Fase 1 — Bootstrap del monorepo

Estructura:

```
publica/
├── apps/
│   ├── mobile/          # Expo
│   ├── web/             # Next.js 15 (público + admin)
│   └── scraper/         # Node + Playwright + node-cron
├── packages/
│   ├── shared/          # zod, tipos, catálogo de productos, distritos
│   ├── supabase/        # cliente tipado, helpers
│   └── ui/              # componentes compartidos cuando aplique
├── supabase/
│   ├── migrations/
│   ├── seed.sql
│   └── functions/
├── data/
│   ├── product_catalog.json     # ~80 productos
│   └── lima_districts.geojson   # TODO: cargar GeoJSON oficial
├── .github/workflows/
├── turbo.json
├── pnpm-workspace.yaml
├── PRD.md
├── README.md
└── .env.example
```

Tareas:
- Inicializar git, pnpm, Turborepo.
- `PRD.md` con el contexto de la sección 0 (para futuras sesiones).
- `README.md` con setup local completo (Supabase CLI, EAS CLI, Vercel CLI, Playwright install, scripts).
- `.gitignore` para Expo, Next.js, Supabase, Playwright cache, env files.
- TypeScript base, ESLint, Prettier compartidos.

**Detente y pide verificación.**

---

## 3. Fase 2 — Modelo de datos

Migraciones en `supabase/migrations/`. Habilita extensiones `postgis`, `pg_cron`, `pg_trgm`.

```sql
-- perfiles
create table profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  phone text,
  home_district text,
  points int default 0,
  reports_count int default 0,
  verified_reports_count int default 0,
  is_banned boolean default false,
  role text not null default 'citizen' check (role in ('citizen','moderator','admin')),
  created_at timestamptz default now()
);

-- catálogo de productos (cerrado, gestionado por admin)
create table products (
  slug text primary key,                -- 'pollo_entero_kg'
  category_slug text not null,          -- 'carnes','abarrotes','frutas','verduras','combustibles','servicios'
  label_es text not null,               -- 'Pollo entero'
  unit text not null,                   -- 'kg','und','lt','gal','m3','pasaje','menu'
  icon text,
  active boolean default true,
  display_order int default 0
);

create table product_categories (
  slug text primary key,
  label_es text not null,
  icon text,
  display_order int default 0
);

-- lugares (mercados, supermercados, bodegas, grifos)
create table places (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  place_type text not null check (place_type in ('mercado','supermercado','bodega','grifo','minimarket','ambulante','otro')),
  chain_slug text,                      -- 'plaza_vea','tottus','metro','wong','vivanda', null para no-cadenas
  location geography(Point, 4326) not null,
  address_text text,
  district text,
  is_sponsored boolean default false,
  sponsor_until date,
  created_at timestamptz default now()
);
create index places_location_gix on places using gist (location);
create index places_district_idx on places (district);

-- reportes de precio
create table price_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid references profiles(id),    -- null si es del scraper
  source text not null check (source in ('user','scraper','seed')),
  scraper_chain text,
  product_slug text not null references products(slug),
  place_id uuid references places(id),         -- nullable si el reporte tiene solo GPS sin lugar resuelto
  price_soles numeric(10,2) not null check (price_soles > 0 and price_soles < 100000),
  location geography(Point, 4326) not null,
  district text not null,
  photo_url text,                              -- requerido para source='user'
  photo_thumbnail_url text,
  cloudinary_public_id text,
  observed_at timestamptz not null default now(),
  status text not null default 'verified'
    check (status in ('verified','pending_verification','rejected')),
  rejection_reason text,
  corroborations int default 0,
  created_at timestamptz default now()
);
create index price_reports_loc_gix on price_reports using gist (location);
create index price_reports_product_observed_idx on price_reports (product_slug, observed_at desc);
create index price_reports_district_product_idx on price_reports (district, product_slug);
create index price_reports_status_idx on price_reports (status);

-- corroboraciones (otro usuario confirma "vi este precio aquí")
create table report_corroborations (
  report_id uuid references price_reports(id) on delete cascade,
  user_id uuid references profiles(id) on delete cascade,
  created_at timestamptz default now(),
  primary key (report_id, user_id)
);

-- canasta personal del usuario
create table user_baskets (
  user_id uuid references profiles(id) on delete cascade,
  product_slug text references products(slug),
  added_at timestamptz default now(),
  primary key (user_id, product_slug)
);

-- distritos de Lima
create table districts (
  id serial primary key,
  name text unique not null,
  geom geography(MultiPolygon, 4326) not null,
  population int
);
create index districts_geom_gix on districts using gist (geom);

-- vistas materializadas para queries rápidas (refrescadas cada hora con pg_cron)
create materialized view price_medians_7d as
select
  product_slug,
  district,
  percentile_cont(0.5) within group (order by price_soles) as median_price,
  count(*) as sample_size,
  min(price_soles) as min_price,
  max(price_soles) as max_price,
  now() as computed_at
from price_reports
where status = 'verified'
  and observed_at >= now() - interval '7 days'
group by product_slug, district;
create unique index on price_medians_7d (product_slug, district);

create materialized view price_medians_lima_7d as
select
  product_slug,
  percentile_cont(0.5) within group (order by price_soles) as median_price,
  count(*) as sample_size,
  now() as computed_at
from price_reports
where status = 'verified'
  and observed_at >= now() - interval '7 days'
group by product_slug;
create unique index on price_medians_lima_7d (product_slug);

-- tendencias semanales para gráficos
create materialized view price_trends_weekly as
select
  product_slug,
  district,
  date_trunc('week', observed_at) as week,
  percentile_cont(0.5) within group (order by price_soles) as median_price,
  count(*) as sample_size
from price_reports
where status = 'verified'
  and observed_at >= now() - interval '90 days'
group by product_slug, district, date_trunc('week', observed_at);

-- audit log admin
create table admin_actions (
  id bigserial primary key,
  admin_id uuid references profiles(id),
  action text not null,
  payload jsonb,
  created_at timestamptz default now()
);
```

**Triggers / funciones:**
- `assign_district()`: BEFORE INSERT/UPDATE en `price_reports` y `places`, setea `district` por `ST_Contains`.
- `auto_verify_or_pend()`: al insertar `price_reports`, si existe una mediana en `price_medians_7d` para ese producto+distrito y el precio se desvía >40%, marca `status='pending_verification'`. Si no hay mediana aún (sample < 5), marca `verified` por defecto.
- `update_profile_stats()`: al cambiar `status` de un reporte de usuario, suma/resta `verified_reports_count` y `points` (1 punto por reporte enviado, +3 si pasa a verified, +5 si tiene 2 corroboraciones).
- pg_cron: `refresh materialized view concurrently price_medians_7d` cada 60 minutos. Igual para los otros 2 MVs.

**RLS (estricto):**
- `profiles`: SELECT propio + admin/moderator. UPDATE solo propio (sin tocar `role`,`is_banned`,`points`).
- `products`, `product_categories`, `places`, `districts`: SELECT público (`anon` y `authenticated`). INSERT/UPDATE/DELETE solo admin.
- `price_reports`:
  - SELECT (público autenticado): todas las filas con `status='verified'`. Las `pending_verification` solo las ve el reportante y admin.
  - INSERT: usuario autenticado no baneado. `source` se fuerza a `'user'` desde un trigger (no se confía en el cliente). El scraper usa la service role key.
  - UPDATE: solo admin (cambio de `status`).
- `report_corroborations`: usuario autenticado puede insertar/borrar su propia fila.
- `user_baskets`: solo dueño.
- `admin_actions`: solo admin.

**Vista pública para mapas:**

```sql
create view public_price_points as
select
  pr.id,
  pr.product_slug,
  pr.price_soles,
  pr.district,
  pr.source,
  pr.observed_at,
  ST_Y(pr.location::geometry) as lat,
  ST_X(pr.location::geometry) as lng,
  pl.name as place_name,
  pl.place_type,
  pl.chain_slug
from price_reports pr
left join places pl on pl.id = pr.place_id
where pr.status = 'verified'
  and pr.observed_at >= now() - interval '14 days';
```

**Seed:**
- `product_categories`: carnes, abarrotes, frutas, verduras, lácteos, panadería, combustibles, gas, servicios.
- `products`: ~80 items. Mínimo obligatorio:
  - Carnes: pollo entero kg, pollo pechuga kg, carne molida kg, hígado pollo kg.
  - Abarrotes: arroz costeño kg, fideos spaghetti 500g, aceite vegetal lt, azúcar rubia kg, sal kg, leche evaporada 400g, atún lata, lentejas kg, frejoles kg.
  - Frutas: plátano kg, manzana kg, mandarina kg, palta fuerte kg, limón kg.
  - Verduras: papa amarilla kg, papa blanca kg, cebolla roja kg, tomate kg, zanahoria kg, ajo kg, choclo und.
  - Lácteos: huevo rosado kg, queso fresco kg.
  - Panadería: pan francés und, pan integral und.
  - Combustibles: gasolina 90 gal, gasolina 95 gal, gasolina 97 gal, diesel B5 gal, GLP vehicular gal.
  - Gas doméstico: balón GLP 10kg, balón GLP 5kg.
  - Servicios: pasaje combi, pasaje metropolitano, menú económico, almuerzo huarique.
  - (Claude: completa hasta 80 con productos limeños comunes; documenta el catálogo en `data/product_catalog.json` como fuente única de verdad y cárgalo via seed).
- `places`: precargar ~30 lugares semilla: Mercado Central, La Parada, Minka, Mercado #1 de Surquillo, Mercado de Magdalena, sucursales principales de Plaza Vea/Tottus/Metro/Wong/Vivanda, y grifos Primax/Repsol/Petroperú representativos.
- `districts`: cargar desde `data/lima_districts.geojson` con script `scripts/load_districts.ts`. Deja el archivo como TODO con comentario indicando fuente (INEI / Geo IDE Perú).

**Detente y pide verificación.**

---

## 4. Fase 3 — Paquete shared y cliente Supabase

- `packages/shared`:
  - `catalog.ts`: importa `product_catalog.json`, exporta `PRODUCTS`, `PRODUCT_CATEGORIES`, helpers tipados.
  - `districts.ts`: lista de 43 distritos de Lima Metropolitana.
  - `schemas.ts`: zod para `createPriceReportSchema`, `priceFiltersSchema`, `basketUpdateSchema`.
  - `constants.ts`: `LIMA_CENTER`, `MAX_PHOTO_MB=4`, `DEVIATION_THRESHOLD=0.4`, `AD_FLAG_DEFAULT=false`.
  - `formatters.ts`: `formatSoles(n)`, `formatChangePercent(n)`.
- `packages/supabase`:
  - Generar tipos: `supabase gen types typescript --linked > database.types.ts`.
  - Exportar `createBrowserClient`, `createServerClient` (Next.js), `createMobileClient` (Expo con AsyncStorage).
  - Helpers: `getMedianForBasket(userId)`, `getMedianByProductDistrict(slug, district)`, `getMapPoints(productSlug, bbox)`, `createPriceReport(input)`, `corroborate(reportId)`, `searchPlaces(query, near)`.

**Detente y pide verificación.**

---

## 5. Fase 4 — App móvil (Expo)

**Estructura `apps/mobile`:**

```
app/
├── (auth)/
│   ├── sign-in.tsx
│   ├── sign-up.tsx
│   └── verify-otp.tsx
├── (tabs)/
│   ├── _layout.tsx           # tabs: Inicio, Mapa, Reportar, Perfil
│   ├── index.tsx             # Home con canasta personal
│   ├── map.tsx               # Mapa por producto
│   ├── report.tsx            # Flujo creación de reporte
│   └── profile.tsx
├── product/[slug].tsx        # Detalle producto: tendencia, ranking, mapa
├── place/[id].tsx            # Detalle lugar: precios reportados
└── _layout.tsx
```

**Home (`(tabs)/index.tsx`) — la pantalla clave:**
1. Hero card: "Tu canasta esta semana — **S/142.30** · +3.1% vs. semana pasada" con sparkline.
2. Lista de tus productos en la canasta, cada uno: ícono, nombre, precio mediano en tu distrito, delta semanal, mini sparkline 4 semanas, botón "ver mapa".
3. Sección "Lo más barato cerca tuyo" — 3 cards: producto + lugar + precio + distancia.
4. Sección "Subió esta semana en Lima" — top 3 productos con mayor delta+.
5. CTA flotante: "📸 Reportar un precio (+3 puntos)".

**Empty state:** si el usuario no eligió canasta aún, mostrar onboarding "Elige 5 productos que compras frecuente" antes de la home real.

**Mapa (`(tabs)/map.tsx`):**
- Selector de producto en la parte superior (chips horizontales con los top 12 productos + "más…").
- Mapa de Lima con pines coloreados por precio relativo (verde = barato, rojo = caro vs. mediana Lima).
- Tap en pin → bottom sheet con foto del precio, lugar, fecha, botón "Cómo llegar" (deeplink Google Maps).
- Filtro: solo verificados / incluir scraper / últimos 7 vs 30 días.

**Reportar (`(tabs)/report.tsx`) — 4 pasos:**
1. **Foto** (obligatoria): tomar con `expo-camera` o elegir galería. Vista previa con opción de retomar.
2. **Ubicación**: GPS automático (`expo-location` alta precisión), mostrar mini-mapa con pin movible, sugerir lugar cercano del catálogo `places` (radio 100m) o "es un lugar nuevo" → form mínimo (nombre + tipo).
3. **Producto y precio**: selector de producto del catálogo con búsqueda, input numérico de precio en S/, unidad autocompletada del catálogo.
4. **Enviar**: upload a Cloudinary vía Edge Function `sign-upload`, luego INSERT en `price_reports`. Confirmación con animación sobria y "+1 punto" / "+3 si lo verificamos".

**Perfil:**
- Foto, nombre, distrito.
- Stats: total reportes, verificados, puntos, posición en ranking distrital.
- Lista de mis reportes con estado.
- Configuración: notificaciones, canasta personal (editar), tema claro/oscuro, cerrar sesión.

**Auth:** Supabase Auth con email/password + Google OAuth + (opcional) teléfono OTP vía Twilio. Persistencia con `expo-secure-store`.

**AdMob (wireado pero apagado):**
- Integrar `react-native-google-mobile-ads`.
- Banner en home + intersticial después de cada 5 reportes enviados.
- Controlado por flag `EXPO_PUBLIC_ADS_ENABLED=false` por defecto. No mostrar nada si flag es false.

**Configuración Expo:**
- `app.config.ts` tipado, lee `process.env.EXPO_PUBLIC_*`.
- Plugins: `expo-camera`, `expo-image-picker`, `expo-location`, `expo-secure-store`, `expo-router`, `react-native-google-mobile-ads`.
- Permisos iOS: `NSCameraUsageDescription`, `NSLocationWhenInUseUsageDescription`, `NSPhotoLibraryUsageDescription` con textos en español explicando uso.
- Permisos Android: `CAMERA`, `ACCESS_FINE_LOCATION`, `READ_MEDIA_IMAGES`, `INTERNET`.
- `eas.json` con perfiles `development`, `preview`, `production`.

**Detente y pide verificación.**

---

## 6. Fase 5 — Web pública (Next.js)

`apps/web` con App Router. Rutas públicas:

```
app/
├── (public)/
│   ├── page.tsx                       # Landing
│   ├── canasta/page.tsx               # Versión web del home (requiere auth)
│   ├── mapa/page.tsx                  # Mapa público por producto
│   ├── producto/[slug]/page.tsx       # Página SEO por producto
│   ├── distrito/[name]/page.tsx       # Página SEO por distrito
│   └── reporte-mensual/[slug]/page.tsx # Reportes públicos mensuales
├── (auth)/
│   ├── login/page.tsx
│   └── registro/page.tsx
```

- **Landing**: hero con "Cuánto cuesta vivir en Lima esta semana", contador en vivo de reportes, gráfico simple de canasta básica Lima 90 días, CTA de descarga Android + "usar versión web".
- **Páginas SEO** (`/producto/[slug]` y `/distrito/[name]`): generadas con SSG + ISR cada hora. Cada combinación producto×distrito = ~3400 páginas indexables. Cada una con título tipo "Precio del pollo entero en Surquillo — promedio S/12.40 hoy". Esto te trae tráfico orgánico desde Google.
- **`/mapa`**: MapLibre + deck.gl con `ScatterplotLayer`. Funciona también sin login.
- **`/reporte-mensual/[slug]`**: el reporte público mensual de inflación callejera. Este es el contenido que la prensa va a citar. SSG, descargable como PDF.

**Detente y pide verificación.**

---

## 7. Fase 6 — Panel admin

`apps/web/app/(admin)`:

- Middleware protege `/admin/*` validando `role in ('admin','moderator')`.
- `/admin` → dashboard de cobertura y operación (Fase 7).
- `/admin/moderacion` → cola de reportes con `status='pending_verification'`:
  - Tabla con foto thumb, producto, precio, mediana actual del distrito, desviación %, lugar, reportante, fecha.
  - Acciones bulk: aprobar, rechazar (con motivo).
  - Acción de banear usuario directamente.
- `/admin/productos` → CRUD del catálogo (activar/desactivar, agregar nuevo producto).
- `/admin/lugares` → CRUD de lugares, marcar como sponsored, fechas de patrocinio.
- `/admin/usuarios` → tabla de profiles, búsqueda, ban/unban, promover a moderator.
- `/admin/exportar` → generar reporte mensual:
  - Filtros: mes, categoría, distrito.
  - Output: CSV detallado + PDF resumen con gráficos (usa `@react-pdf/renderer`).
  - Guarda exportaciones en `admin_actions` para auditoría.

**Detente y pide verificación.**

---

## 8. Fase 7 — Dashboard admin (operación + cobertura)

`/admin` página principal:

- 4 KPI cards: total reportes hoy/semana/mes, usuarios activos esta semana, productos con cobertura suficiente (≥5 reportes/semana), % distritos con cobertura mínima.
- **Mapa de cobertura geográfica**: heatmap de Lima coloreado por densidad de reportes últimos 7 días. Identifica distritos sin data.
- Tabla "Productos sin cobertura" — productos+distritos donde no hay reportes recientes (oportunidad para incentivar / scrapear).
- Line chart "Reportes por día" últimos 60 días, separado por `source` (user vs scraper vs seed).
- Bar chart "Top 10 reportantes del mes".
- Indicador de salud del scraper (último run por cadena, errores).

Implementación: usa las MVs `price_medians_7d` y agregados server-side. Para el heatmap usa downsampling si > 5k puntos.

**Detente y pide verificación.**

---

## 9. Fase 8 — Scraper (`apps/scraper`)

Servicio Node + TypeScript + Playwright + node-cron, deployable a Railway/Fly.io.

**Estructura:**

```
apps/scraper/
├── src/
│   ├── index.ts                # cron orchestrator
│   ├── adapters/
│   │   ├── plazaVea.ts
│   │   ├── tottus.ts
│   │   ├── metro.ts
│   │   ├── wong.ts
│   │   └── vivanda.ts
│   ├── lib/
│   │   ├── browser.ts          # Playwright launcher + stealth básico
│   │   ├── normalize.ts        # mapear nombres de productos a `product_slug` del catálogo
│   │   ├── supabase.ts         # cliente service-role
│   │   └── robots.ts           # checa robots.txt antes de scrapear
│   └── types.ts
├── Dockerfile
├── package.json
└── README.md
```

**Reglas de scraping:**
- Lee y respeta `robots.txt` antes de cada corrida. Si prohíbe, **salta esa cadena y reporta**.
- Rate limit: 1 request cada 2-4 segundos por dominio. User-Agent identificable con contacto.
- Cada adaptador devuelve `{ chain, store_location?, product_external_id, product_name_raw, price, observed_at }`.
- Normalización: tabla local `product_alias` en el scraper que mapea `product_name_raw` → `product_slug`. Items no mapeados van a una cola para revisión manual del admin.
- Inserta en `price_reports` con `source='scraper'`, `scraper_chain=...`, `place_id` resuelto al `places` correspondiente (sucursal específica si es identificable; si no, usa el "store representativo" de la cadena en Lima).
- Cron: corre 1x al día a las 5am hora Lima por cadena, escalonado.

**Configuración:**
- `.env` separado del resto del repo: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `SCRAPER_USER_AGENT`, `SCRAPER_CONTACT_EMAIL`.
- Logs estructurados (pino).
- Healthcheck endpoint HTTP simple para Railway/Fly.

**Disclaimer legal**: Claude debe incluir en `apps/scraper/README.md` un párrafo claro: el scraper accede a datos públicos respetando robots.txt y rate limits; si una plataforma envía cease & desist, esa cadena se desactiva inmediatamente.

**Detente y pide verificación.**

---

## 10. Fase 9 — Edge Functions

En `supabase/functions/`:

1. **`sign-upload`**: valida JWT del usuario, retorna firma Cloudinary con `folder=price_reports/${user_id}`, `max_file_size=4MB`, `allowed_formats=jpg,png,webp`, eager transform a 1280px + thumbnail 400px.
2. **`reverse-geocode`**: `{lat,lng}` → dirección. Usa Nominatim respetando UA y rate limit, cachea en tabla `geocoding_cache` 30 días.
3. **`weekly-digest`**: pg_cron-triggered semanalmente, calcula deltas de la canasta de cada usuario y envía notificación push (móvil) + email (web) con el resumen. **En MVP genera solo el payload, push real queda como TODO**.
4. **`monthly-report`**: pg_cron-triggered mensualmente día 1, genera el reporte público mensual de inflación callejera y guarda como JSON en bucket público.

**Detente y pide verificación.**

---

## 11. Fase 10 — Variables de entorno

**`.env.example` raíz (Supabase CLI):**
```
SUPABASE_PROJECT_REF=
SUPABASE_DB_PASSWORD=
SUPABASE_ACCESS_TOKEN=
```

**`apps/web/.env.example`:**
```
# Públicas
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=
NEXT_PUBLIC_MAPLIBRE_STYLE_URL=          # MapTiler / Stadia / OpenFreeMap
NEXT_PUBLIC_SITE_URL=https://cuantocuesta.pe
NEXT_PUBLIC_ADS_ENABLED=false
# Servidor
SUPABASE_SERVICE_ROLE_KEY=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
NOMINATIM_USER_AGENT=CuantoCuestaLima/1.0 (contacto@cuantocuesta.pe)
```

**`apps/mobile/.env.example`:**
```
EXPO_PUBLIC_SUPABASE_URL=
EXPO_PUBLIC_SUPABASE_ANON_KEY=
EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME=
EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_KEY=
EXPO_PUBLIC_GOOGLE_MAPS_IOS_KEY=
EXPO_PUBLIC_API_BASE=                    # url base de edge functions
EXPO_PUBLIC_ADS_ENABLED=false
EXPO_PUBLIC_ADMOB_ANDROID_APP_ID=
EXPO_PUBLIC_ADMOB_IOS_APP_ID=
EXPO_PUBLIC_ADMOB_BANNER_UNIT_ANDROID=
EXPO_PUBLIC_ADMOB_INTERSTITIAL_UNIT_ANDROID=
```

**`apps/scraper/.env.example`:**
```
SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
SCRAPER_USER_AGENT=CuantoCuestaBot/1.0 (+https://cuantocuesta.pe/bot)
SCRAPER_CONTACT_EMAIL=contacto@cuantocuesta.pe
ENABLED_CHAINS=plaza_vea,tottus,metro,wong,vivanda
RUN_HOUR_LIMA=5
```

**Vercel secrets** (documenta en README qué subir Production/Preview/Development): todas las del web `.env.example`.

**Supabase Edge Function secrets** (`supabase secrets set ...`):
```
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
NOMINATIM_USER_AGENT=
```

**EAS Secrets** para móvil (`eas secret:create`):
```
EXPO_PUBLIC_SUPABASE_URL
EXPO_PUBLIC_SUPABASE_ANON_KEY
EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_KEY
EXPO_PUBLIC_GOOGLE_MAPS_IOS_KEY
EXPO_PUBLIC_ADMOB_*
```

**Railway/Fly secrets** (scraper): todas las del scraper `.env.example`.

**Google Play Console** (documentar en README):
1. Cuenta de desarrollador (US$25 una vez).
2. App nueva, ficha completa en español: descripción corta y larga, screenshots (6+ Android phone, 2 tablet), ícono 512×512, feature graphic 1024×500, política de privacidad publicada en `cuantocuesta.pe/privacidad`.
3. Política de datos: declara recolección de ubicación, fotos, email, retención y uso de AdMob.
4. AdMob: crear cuenta AdMob, app, unidades de anuncio (banner + intersticial), pegar IDs en EAS Secrets.
5. Build de producción: `eas build --platform android --profile production`.
6. Submit: `eas submit --platform android` (configurar service account de Play Console).
7. Track interno → cerrado → abierto → producción.

**Detente y pide verificación.**

---

## 12. Fase 11 — CI/CD, tests y deploy

- GitHub Actions: PR workflow con `pnpm lint`, `pnpm typecheck`, `pnpm test`. Workflow de migración Supabase aplicado a proyecto preview.
- Tests mínimos:
  - Unit de zod schemas en `packages/shared`.
  - Unit del normalizador del scraper (mapeo de nombres → slug).
  - Test pgTAP / script SQL: que un usuario anónimo no pueda leer `pending_verification` ajenos; que el trigger `auto_verify_or_pend` ponga `pending` cuando hay desviación >40%.
  - Test e2e Playwright: login web → ver mapa → cambiar producto → ver pines.
- Vercel: deploys automáticos web (preview por PR, prod en main).
- EAS: documenta comandos `eas build --profile preview` (QA) y `eas submit --platform android` (prod).
- Railway/Fly: deploy del scraper desde main, cron interno con node-cron.
- Sentry opcional para web + móvil (DSN en env, deja TODO si no quieres aún).

**Detente y pide verificación. Indica al usuario que ejecute:**
1. `supabase db push` contra el proyecto producción.
2. UPDATE manual a `profiles.role='admin'` para el primer admin.
3. Carga del GeoJSON de Lima.
4. Primera corrida manual del scraper (un solo adaptador) para validar.

---

## 13. Criterios de aceptación MVP

- [ ] Un usuario nuevo se registra, elige 5 productos para su canasta, y ve el costo total estimado de inmediato (usando data del scraper aunque no haya subido nada).
- [ ] El scraper corre 1x/día y mete ≥1000 reportes nuevos por corrida exitosa.
- [ ] Un reporte de usuario con desviación >40% entra como `pending_verification` automáticamente.
- [ ] La mediana de un producto+distrito se actualiza dentro de 1 hora de un reporte verificado.
- [ ] El mapa renderiza < 2s con 10k puntos.
- [ ] Las páginas SEO `/producto/[slug]` están indexadas y Lighthouse ≥90.
- [ ] El admin puede exportar el reporte mensual de inflación callejera como PDF.
- [ ] Build de Android publicable en Play Store interno.
- [ ] RLS impide que el frontend lea `reporter_id` o `price_reports.status='pending_verification'` de otros.

---

## 14. Fuera de scope (NO implementar en MVP)

- Comentarios, chat, votos sociales tipo TikTok.
- Compras o delivery integrado.
- iOS Store submission (solo Android en MVP).
- Notificaciones push reales (solo deja el payload generado).
- Multi-país (solo Lima).
- Login social distinto a Google.
- Pagos para listings patrocinados — gestión manual del admin por ahora.
- Cobertura de productos fuera del catálogo cerrado.
- Moderación automática con IA — solo manual en cola.

Si el usuario los pide, propónlos como Fase 2 post-MVP. No los agregues silenciosamente.

---

## 15. Empieza

Comienza con la **Fase 1 — Bootstrap del monorepo**. Antes de tocar archivos, imprime un resumen de decisiones, lista los comandos que vas a ejecutar y los archivos que vas a crear, y pide confirmación.
