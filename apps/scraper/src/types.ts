export type ChainSlug = 'plaza_vea' | 'tottus' | 'metro' | 'wong' | 'vivanda';

/** Resultado bruto que un adaptador devuelve por cada item scrapeado. */
export type RawPrice = {
  /** Nombre del producto tal como aparece en el sitio. */
  product_name_raw: string;
  /** ID externo del producto en el sitio (SKU/URL slug) — útil para deduplicar. */
  external_id?: string;
  /** Precio en soles. */
  price: number;
  /** URL del producto si el sitio la expone. */
  url?: string;
};

export type AdapterContext = {
  chain: ChainSlug;
  /** UA con email de contacto. */
  userAgent: string;
  /** Ventana de delay aleatorio entre requests. */
  minDelayMs: number;
  maxDelayMs: number;
};

export type AdapterResult = {
  chain: ChainSlug;
  startedAt: string;
  finishedAt: string;
  itemsFound: number;
  itemsSaved: number;
  itemsSkippedNoMapping: number;
  itemsSkippedDuplicate: number;
  errors: string[];
};

export type Adapter = {
  chain: ChainSlug;
  /** Dominio raíz para verificar robots.txt. */
  baseUrl: string;
  /** Lo que ejecuta el adaptador: navega y emite items. Yields para procesar uno a uno. */
  scrape(ctx: AdapterContext): AsyncIterable<RawPrice>;
};
