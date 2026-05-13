# @cuanto/web

Portal público + panel admin de Cuánto Cuesta Lima. Next.js 15 App Router.

Estructura prevista (se construye en fases 5-7 del MASTER_PROMPT):

```
src/
└── app/
    ├── (public)/
    │   ├── page.tsx                       # Landing
    │   ├── canasta/page.tsx               # Home autenticada (canasta personal)
    │   ├── mapa/page.tsx                  # Mapa público por producto
    │   ├── producto/[slug]/page.tsx       # Página SEO por producto
    │   ├── distrito/[name]/page.tsx       # Página SEO por distrito
    │   └── reporte-mensual/[slug]/page.tsx
    ├── (auth)/
    │   ├── login/page.tsx
    │   └── registro/page.tsx
    └── (admin)/
        ├── admin/page.tsx                 # Dashboard operación
        ├── admin/moderacion/page.tsx
        ├── admin/productos/page.tsx
        ├── admin/lugares/page.tsx
        ├── admin/usuarios/page.tsx
        └── admin/exportar/page.tsx
```

## Setup

```bash
cp .env.example .env.local
# completa los valores
pnpm dev
```

## Deploy

Vercel con auto-deploy desde `main`. Variables en Vercel project settings — ver `.env.example`.
