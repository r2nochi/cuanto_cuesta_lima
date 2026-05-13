import { describe, expect, it } from 'vitest';
import {
  basketUpdateSchema,
  createPriceReportSchema,
  limaLatLngSchema,
  priceFiltersSchema,
  profileUpdateSchema,
} from '../schemas';
import { LIMA_CENTER } from '../constants';

const validLatLng = { lat: LIMA_CENTER.lat, lng: LIMA_CENTER.lng };

describe('limaLatLngSchema', () => {
  it('acepta coordenadas dentro de Lima', () => {
    expect(limaLatLngSchema.parse(validLatLng)).toEqual(validLatLng);
  });

  it('rechaza latitud fuera del bounding box', () => {
    const res = limaLatLngSchema.safeParse({ lat: 0, lng: -77 });
    expect(res.success).toBe(false);
  });

  it('rechaza longitud fuera del bounding box', () => {
    const res = limaLatLngSchema.safeParse({ lat: -12, lng: 0 });
    expect(res.success).toBe(false);
  });
});

describe('createPriceReportSchema', () => {
  const base = {
    product_slug: 'pollo_entero_kg',
    price_soles: 12.5,
    location: validLatLng,
    photo_url: 'https://res.cloudinary.com/x/img.jpg',
    photo_thumbnail_url: 'https://res.cloudinary.com/x/thumb.jpg',
    cloudinary_public_id: 'price_reports/abc/img',
  };

  it('acepta payload válido', () => {
    expect(createPriceReportSchema.parse(base)).toBeDefined();
  });

  it('rechaza producto fuera del catálogo', () => {
    const res = createPriceReportSchema.safeParse({ ...base, product_slug: 'no_existe' });
    expect(res.success).toBe(false);
  });

  it('rechaza precio cero o negativo', () => {
    expect(createPriceReportSchema.safeParse({ ...base, price_soles: 0 }).success).toBe(false);
    expect(createPriceReportSchema.safeParse({ ...base, price_soles: -5 }).success).toBe(false);
  });

  it('rechaza precio absurdamente alto', () => {
    expect(createPriceReportSchema.safeParse({ ...base, price_soles: 999_999 }).success).toBe(
      false,
    );
  });

  it('rechaza URLs no válidas', () => {
    expect(
      createPriceReportSchema.safeParse({ ...base, photo_url: 'no-url' }).success,
    ).toBe(false);
  });
});

describe('basketUpdateSchema', () => {
  it('acepta entre 1 y 40 productos válidos', () => {
    const res = basketUpdateSchema.parse({
      product_slugs: ['pollo_entero_kg', 'arroz_costeno_kg'],
    });
    expect(res.product_slugs).toHaveLength(2);
  });

  it('rechaza canasta vacía', () => {
    expect(basketUpdateSchema.safeParse({ product_slugs: [] }).success).toBe(false);
  });

  it('rechaza canasta de más de 40 items', () => {
    const slugs = Array(41).fill('pollo_entero_kg');
    expect(basketUpdateSchema.safeParse({ product_slugs: slugs }).success).toBe(false);
  });

  it('rechaza slugs no válidos', () => {
    expect(
      basketUpdateSchema.safeParse({ product_slugs: ['cualquier_cosa'] }).success,
    ).toBe(false);
  });
});

describe('priceFiltersSchema', () => {
  it('default days = 7', () => {
    expect(priceFiltersSchema.parse({}).days).toBe(7);
  });

  it('rechaza distrito desconocido', () => {
    expect(
      priceFiltersSchema.safeParse({ district: 'Pinar del Río' }).success,
    ).toBe(false);
  });

  it('acepta distrito de Lima', () => {
    expect(priceFiltersSchema.parse({ district: 'Miraflores' }).district).toBe('Miraflores');
  });
});

describe('profileUpdateSchema', () => {
  it('acepta teléfono peruano básico', () => {
    expect(profileUpdateSchema.parse({ phone: '+51987654321' }).phone).toBe('+51987654321');
  });

  it('rechaza teléfono con letras', () => {
    expect(profileUpdateSchema.safeParse({ phone: 'abc' }).success).toBe(false);
  });

  it('rechaza display_name menor a 2 caracteres', () => {
    expect(profileUpdateSchema.safeParse({ display_name: 'a' }).success).toBe(false);
  });
});
