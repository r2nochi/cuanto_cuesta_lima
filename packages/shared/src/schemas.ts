import { z } from 'zod';
import { isValidProductSlug } from './catalog';
import { LIMA_BOUNDS } from './constants';
import { LIMA_DISTRICTS } from './districts';

export const productSlugSchema = z
  .string()
  .min(1)
  .refine(isValidProductSlug, { message: 'Producto no está en el catálogo' });

export const limaLatLngSchema = z.object({
  lat: z
    .number()
    .gte(LIMA_BOUNDS.minLat, 'Latitud fuera de Lima')
    .lte(LIMA_BOUNDS.maxLat, 'Latitud fuera de Lima'),
  lng: z
    .number()
    .gte(LIMA_BOUNDS.minLng, 'Longitud fuera de Lima')
    .lte(LIMA_BOUNDS.maxLng, 'Longitud fuera de Lima'),
});

export const placeTypeSchema = z.enum([
  'mercado',
  'supermercado',
  'bodega',
  'grifo',
  'minimarket',
  'ambulante',
  'otro',
]);

export const createPriceReportSchema = z.object({
  product_slug: productSlugSchema,
  price_soles: z
    .number()
    .positive('El precio debe ser mayor a 0')
    .lt(100000, 'Precio demasiado alto'),
  location: limaLatLngSchema,
  place_id: z.string().uuid().optional(),
  new_place: z
    .object({
      name: z.string().min(2).max(120),
      place_type: placeTypeSchema,
    })
    .optional(),
  photo_url: z.string().url(),
  photo_thumbnail_url: z.string().url(),
  cloudinary_public_id: z.string().min(1),
  observed_at: z.string().datetime().optional(),
});

export type CreatePriceReportInput = z.infer<typeof createPriceReportSchema>;

export const priceFiltersSchema = z.object({
  product_slug: productSlugSchema.optional(),
  district: z.enum(LIMA_DISTRICTS).optional(),
  source: z.enum(['user', 'scraper', 'seed']).optional(),
  days: z.number().int().positive().max(90).default(7),
});

export type PriceFilters = z.infer<typeof priceFiltersSchema>;

export const basketUpdateSchema = z.object({
  product_slugs: z.array(productSlugSchema).min(1).max(40),
});

export type BasketUpdate = z.infer<typeof basketUpdateSchema>;

export const profileUpdateSchema = z.object({
  display_name: z.string().min(2).max(60).optional(),
  phone: z
    .string()
    .regex(/^\+?\d{6,15}$/, 'Teléfono inválido')
    .optional(),
  home_district: z.enum(LIMA_DISTRICTS).optional(),
});

export type ProfileUpdate = z.infer<typeof profileUpdateSchema>;
