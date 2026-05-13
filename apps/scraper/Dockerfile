# Multi-stage para mantener la imagen pequeña.
# Playwright provee imágenes oficiales con Chromium preinstalado.
FROM mcr.microsoft.com/playwright:v1.48.0-jammy AS base
WORKDIR /app

# Instalar pnpm
RUN corepack enable && corepack prepare pnpm@9.12.0 --activate

# Copiar manifests del monorepo para aprovechar cache
COPY pnpm-workspace.yaml pnpm-lock.yaml package.json ./
COPY apps/scraper/package.json apps/scraper/
COPY packages/shared/package.json packages/shared/
COPY packages/supabase/package.json packages/supabase/

RUN pnpm install --frozen-lockfile --filter @cuanto/scraper... --prod=false

# Copiar código fuente
COPY tsconfig.base.json ./
COPY apps/scraper apps/scraper
COPY packages/shared packages/shared
COPY packages/supabase packages/supabase
COPY data data

# Build
RUN pnpm --filter @cuanto/scraper build

# Runtime
FROM mcr.microsoft.com/playwright:v1.48.0-jammy
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=8080

RUN corepack enable && corepack prepare pnpm@9.12.0 --activate

COPY --from=base /app /app

EXPOSE 8080

CMD ["node", "apps/scraper/dist/index.js"]
