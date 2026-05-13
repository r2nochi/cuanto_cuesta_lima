# @cuanto/mobile

App móvil de Cuánto Cuesta Lima. Expo + Expo Router. Target Android (Play Store) en MVP.

Estructura prevista (se construye en fase 4 del MASTER_PROMPT):

```
app/
├── (auth)/
│   ├── sign-in.tsx
│   ├── sign-up.tsx
│   └── verify-otp.tsx
├── (tabs)/
│   ├── _layout.tsx       # Tabs: Inicio · Mapa · Reportar · Perfil
│   ├── index.tsx         # Home con canasta personal
│   ├── map.tsx           # Mapa por producto
│   ├── report.tsx        # Flujo de reportar (cámara → GPS → producto → enviar)
│   └── profile.tsx
├── product/[slug].tsx
├── place/[id].tsx
└── _layout.tsx
```

## Setup

```bash
cp .env.example .env.local
pnpm dev          # arranca Expo (Metro)
```

Para correr en dispositivo físico: instala Expo Go o usa un development build (`eas build --profile development`).

## Deploy a Play Store

Ver detalles completos en [MASTER_PROMPT.md sección 11](../../MASTER_PROMPT.md).

```bash
eas build --platform android --profile production
eas submit --platform android
```
