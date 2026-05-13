export const LIMA_CENTER = { lat: -12.0464, lng: -77.0428 } as const;

export const LIMA_BOUNDS = {
  minLat: -12.52,
  maxLat: -11.57,
  minLng: -77.21,
  maxLng: -76.62,
} as const;

export const MAX_PHOTO_MB = 4;
export const MAX_PHOTO_BYTES = MAX_PHOTO_MB * 1024 * 1024;

/** Reportes con desviación mayor a este % vs. mediana entran a moderación. */
export const DEVIATION_THRESHOLD = 0.4;

/** Tamaño mínimo de muestra antes de considerar la mediana confiable. */
export const MIN_MEDIAN_SAMPLE = 5;

/** Ventana de cómputo de medianas. */
export const MEDIAN_WINDOW_DAYS = 7;

/** Feature flag default — ads están apagados hasta tener volumen. */
export const AD_FLAG_DEFAULT = false;

/** Puntos por evento. */
export const POINTS = {
  REPORT_SUBMITTED: 1,
  REPORT_VERIFIED: 3,
  REPORT_CORROBORATED: 5,
} as const;

export const SOLES = 'S/' as const;
