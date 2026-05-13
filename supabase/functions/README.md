# Edge Functions (Deno)

3 funciones desplegables al runtime de Supabase Edge.

| Función | Auth | Qué hace |
|---|---|---|
| `sign-upload` | usuario | Genera firma Cloudinary con folder por user_id, max 4MB, transformaciones eager 1280px + thumb 400px |
| `reverse-geocode` | usuario | `{lat,lng}` → `{address_text, district}`. Cachea 30 días en `geocoding_cache` |
| `monthly-report` | staff | `?month=YYYY-MM&prev=YYYY-MM` → JSON con medianas por producto, delta % vs mes anterior, ranking distritos |

## Deploy

```bash
supabase link --project-ref <ref>

# Setear secrets
supabase secrets set \
  CLOUDINARY_API_KEY=... \
  CLOUDINARY_API_SECRET=... \
  NOMINATIM_USER_AGENT="CuantoCuestaLima/1.0 (contacto@cuantocuesta.pe)"

# Deploy todas
supabase functions deploy sign-upload --no-verify-jwt=false
supabase functions deploy reverse-geocode --no-verify-jwt=false
supabase functions deploy monthly-report --no-verify-jwt=false
```

> `SUPABASE_URL`, `SUPABASE_ANON_KEY` y `SUPABASE_SERVICE_ROLE_KEY` los inyecta Supabase automáticamente en el runtime de las edge functions.

## Notas de seguridad

- **`sign-upload`** firma solo `folder`, `timestamp` y `eager`. El folder forzado a `price_reports/${user_id}` evita que un usuario suba a la carpeta de otro.
- **`reverse-geocode`** corre auth obligatoria — Nominatim tiene rate limits agresivos, no exponerlo anónimo.
- **`monthly-report`** valida `role in ('admin','moderator')` antes de procesar. Cada llamada queda en `admin_actions`.

## Test local

```bash
supabase functions serve sign-upload --env-file ./supabase/.env.local
# en otra terminal:
curl -X POST http://localhost:54321/functions/v1/sign-upload \
  -H "Authorization: Bearer $JWT"
```
