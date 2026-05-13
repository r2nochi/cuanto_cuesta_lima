# Guía de Deploy — Cuánto Cuesta Lima

Pasos completos para llevar el proyecto de cero a producción.

## Orden de despliegue

```
1. Supabase (BD + Auth + Storage + Edge Functions)
2. Cloudinary (almacenamiento de fotos)
3. Vercel (web Next.js)
4. Fly.io o Railway (scraper)
5. EAS + Google Play Console (móvil Android)
```

---

## 1. Supabase

### 1.1 Crear proyecto

1. Crea cuenta en https://supabase.com.
2. **New project** → región `South America (São Paulo)`. Latencia desde Lima es la mejor disponible.
3. Plan Free está bien para MVP (500MB BD, 1GB storage, 50k MAU). Cuando crezcas, upgrade a Pro.
4. Anota `Project URL` y los keys (`anon` y `service_role`) — están en **Settings → API**.
5. Anota `Project Ref` (en la URL del dashboard).

### 1.2 Link local y aplicar migraciones

```bash
npm i -g supabase
supabase login
supabase link --project-ref <ref>
supabase db push                          # aplica migrations
```

### 1.3 Seed inicial

```bash
# En .env raíz pon SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY
pnpm tsx scripts/seed_catalog.ts          # carga 10 categorías + 80 productos
```

Para el GeoJSON de distritos (necesario para asignación automática):
1. Descarga GeoJSON oficial de Geo IDE Perú o INEI.
2. Guárdalo en `data/lima_districts.geojson`.
3. `pnpm tsx scripts/load_districts.ts`.

### 1.4 Crear primer admin

```sql
-- En el SQL editor de Supabase:
update profiles set role = 'admin' where id = 'tu-uuid-de-auth.users';
```

### 1.5 Edge Functions

```bash
supabase secrets set \
  CLOUDINARY_API_KEY=<key> \
  CLOUDINARY_API_SECRET=<secret> \
  NOMINATIM_USER_AGENT="CuantoCuestaLima/1.0 (contacto@cuantocuesta.pe)"

supabase functions deploy sign-upload
supabase functions deploy reverse-geocode
supabase functions deploy monthly-report
```

---

## 2. Cloudinary

1. Crea cuenta en https://cloudinary.com (Free tier: 25 créditos/mes ~ 25GB delivery).
2. Anota `Cloud name`, `API Key`, `API Secret`.
3. En **Settings → Security** desactiva uploads anónimos (force signed).

---

## 3. Vercel (web)

### 3.1 Crear proyecto

1. Conecta el repo en https://vercel.com.
2. Root directory: `apps/web`.
3. Framework preset: **Next.js**.
4. Build command: `pnpm --filter @cuanto/web build`.
5. Install command: `pnpm install --frozen-lockfile`.

### 3.2 Variables de entorno

En **Settings → Environment Variables** agrega todas las de `apps/web/.env.example`:

| Variable | Production | Preview |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | ✅ | ✅ |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | ✅ | ✅ |
| `NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` | ✅ | ✅ |
| `NEXT_PUBLIC_MAPLIBRE_STYLE_URL` | ✅ | ✅ |
| `NEXT_PUBLIC_SITE_URL` | `https://cuantocuesta.pe` | URL preview |
| `NEXT_PUBLIC_ADS_ENABLED` | `false` (hasta tener volumen) | `false` |
| `SUPABASE_SERVICE_ROLE_KEY` | ✅ | ✅ |
| `CLOUDINARY_API_KEY` | ✅ | ✅ |
| `CLOUDINARY_API_SECRET` | ✅ | ✅ |

### 3.3 Dominio

1. Compra el dominio (Namecheap, Google Domains).
2. En Vercel **Settings → Domains** → agrega `cuantocuesta.pe` y `www`.
3. Apunta DNS según las instrucciones que muestra Vercel.

---

## 4. Scraper (Fly.io)

### 4.1 Setup inicial

```bash
brew install flyctl   # o iwr https://fly.io/install.ps1 -useb | iex
fly auth signup
cd apps/scraper
fly launch --no-deploy   # acepta el fly.toml existente
```

### 4.2 Secrets

```bash
fly secrets set \
  SUPABASE_URL=https://<ref>.supabase.co \
  SUPABASE_SERVICE_ROLE_KEY=<service-role> \
  SCRAPER_USER_AGENT="CuantoCuestaBot/1.0 (+https://cuantocuesta.pe/bot)" \
  SCRAPER_CONTACT_EMAIL=contacto@cuantocuesta.pe \
  ENABLED_CHAINS=plaza_vea,tottus,metro,wong,vivanda \
  INTERNAL_TRIGGER_SECRET=$(openssl rand -hex 32)
```

### 4.3 Deploy

```bash
fly deploy
fly logs                  # verifica que arrancó bien
curl https://cuantocuesta-scraper.fly.dev/health
```

### 4.4 Probar una corrida manual

```bash
curl -X POST https://cuantocuesta-scraper.fly.dev/run \
  -H "x-internal-secret: <INTERNAL_TRIGGER_SECRET>"

fly logs   # observar lo que pasa
```

> **Importante:** antes de habilitar producción, corre cada adaptador en dry-run y ajusta los selectores CSS contra el HTML real. Ver `apps/scraper/README.md`.

---

## 5. App móvil — EAS + Google Play

### 5.1 Cuenta de desarrollador

1. Crea cuenta en https://play.google.com/console/developers (US$25 una vez, no anual).
2. Verifica identidad (DNI/pasaporte). Toma 1–3 días.

### 5.2 EAS

```bash
npm i -g eas-cli
eas login
cd apps/mobile
eas init                  # crea el projectId, lo escribe en app.config.ts
```

### 5.3 EAS Secrets

```bash
eas secret:create --scope project --name EXPO_PUBLIC_SUPABASE_URL --value "https://<ref>.supabase.co"
eas secret:create --scope project --name EXPO_PUBLIC_SUPABASE_ANON_KEY --value "<anon>"
eas secret:create --scope project --name EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME --value "<cloud>"
eas secret:create --scope project --name EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_KEY --value "<gmaps-android-key>"
eas secret:create --scope project --name EXPO_PUBLIC_API_BASE --value "https://<ref>.supabase.co/functions/v1"
# AdMob (opcional para MVP — déjalo en false hasta tener volumen)
eas secret:create --scope project --name EXPO_PUBLIC_ADMOB_ANDROID_APP_ID --value "ca-app-pub-..."
```

### 5.4 Google Maps API Key (Android)

1. Crea proyecto en https://console.cloud.google.com.
2. Habilita **Maps SDK for Android** y **Geocoding API** (opcional).
3. **Credentials → Create credential → API key**.
4. Restringe la key:
   - Application restrictions: Android apps → agregar package `pe.cuantocuesta.app` + SHA1 de tu keystore.
   - API restrictions: solo Maps SDK for Android.
5. Pega la key como `EXPO_PUBLIC_GOOGLE_MAPS_ANDROID_KEY`.

### 5.5 Build de producción

```bash
eas build --platform android --profile production
```

Toma ~15–25 min. Cuando termine, descarga el `.aab` o usa `eas submit`.

### 5.6 Submit a Play Console

#### Ficha de la app (en español)

- **Título:** Cuánto Cuesta Lima
- **Descripción corta (80 car.):** Precios reales de Lima reportados por la comunidad. Tu canasta semanal.
- **Descripción larga:** ver `docs/play-store-description.md`.
- **Categoría:** Compras o Estilo de vida.
- **Etiqueta de contenido:** Para todos.
- **Política de privacidad:** debe estar en `https://cuantocuesta.pe/privacidad` (template en este repo).

#### Assets

| Asset | Especificaciones |
|---|---|
| Ícono | 512×512 PNG opaco |
| Feature graphic | 1024×500 JPG/PNG |
| Phone screenshots | mín 2, máx 8, 1080×1920+ |
| Tablet screenshots | opcional, recomendado 2 |

#### Política de datos

Declara:
- **Ubicación precisa** → para registrar dónde se vio el precio. No se comparte con terceros.
- **Fotos del dispositivo** → para subir la foto del precio reportado. Almacenadas en Cloudinary.
- **Email** → identificar al usuario. No se vende.
- **Identificadores de usuario (UUID)** → analíticas internas.

#### AdMob

Si planeas activar ads:
1. Crea cuenta en https://admob.google.com.
2. Agrega tu app, conéctala al package `pe.cuantocuesta.app`.
3. Crea unidades de anuncio (Banner + Intersticial).
4. Pega los IDs en EAS Secrets (`EXPO_PUBLIC_ADMOB_*`).
5. Cambia `EXPO_PUBLIC_ADS_ENABLED=true` en el perfil `production` de `eas.json`.

> **Importante:** No actives ads hasta tener > 5k usuarios activos. Antes de eso son centavos y degradan la experiencia.

### 5.7 Submit

```bash
eas submit --platform android --profile production
```

La primera vez te pide:
- Service account key JSON de Google Play Console (Setup → API Access → Create service account → asigna rol "Release manager").
- Track inicial: **internal testing** (5 personas máximo, validas en grupo cerrado primero).

Cuando estés listo: promueve de internal → closed beta → open beta → production desde Play Console.

---

## Checklist final pre-lanzamiento

- [ ] BD en Supabase con todas las migraciones aplicadas
- [ ] 80 productos + 43 distritos seedeados
- [ ] GeoJSON de Lima cargado (sin esto, `district` queda nulo)
- [ ] Primer admin manualmente promovido
- [ ] Edge functions desplegadas y secrets seteados
- [ ] Cloudinary configurado, signed uploads forzados
- [ ] Vercel desplegado en `cuantocuesta.pe` con todas las env vars
- [ ] Scraper en Fly.io respondiendo `/health`, robots.txt verificado para cada cadena
- [ ] Selectores de scraper afinados con dry-run para al menos 1 cadena
- [ ] Política de privacidad publicada en `/privacidad`
- [ ] Ícono y screenshots de Play Store generados
- [ ] Build EAS production exitoso
- [ ] App en testing interno de Play Console con al menos 3 cuentas

---

## Monitoreo continuo

- **Supabase:** dashboard de queries lentos, alertas de cuota.
- **Vercel:** logs de funciones, deploys fallidos en email.
- **Fly:** `fly logs --tail` durante las primeras corridas del scraper.
- **Play Console:** crashes, ANRs, reviews semanalmente.
- **Cloudinary:** créditos consumidos (free tier es generoso pero finito).
