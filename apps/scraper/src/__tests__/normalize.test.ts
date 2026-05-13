import { describe, expect, it } from 'vitest';
import { normalizeProductName } from '../lib/normalize';

describe('normalizeProductName', () => {
  it('mapea pollo entero', () => {
    expect(normalizeProductName('Pollo Entero San Fernando x kg')).toBe('pollo_entero_kg');
  });

  it('mapea pechuga de pollo', () => {
    expect(normalizeProductName('Pechuga de Pollo Sin Hueso')).toBe('pollo_pechuga_kg');
  });

  it('mapea arroz costeño tolerando acentos', () => {
    expect(normalizeProductName('Arroz Costeño Extra 1kg')).toBe('arroz_costeno_kg');
  });

  it('mapea aceite vegetal', () => {
    expect(normalizeProductName('Aceite Vegetal Primor 1L')).toBe('aceite_vegetal_lt');
  });

  it('mapea papa amarilla', () => {
    expect(normalizeProductName('Papa Amarilla Tumbay x kg')).toBe('papa_amarilla_kg');
  });

  it('mapea balón GLP 10kg', () => {
    expect(normalizeProductName('Balon de Gas GLP 10 Kilos')).toBe('balon_glp_10kg');
  });

  it('no mapea salsa cuando regla excluye', () => {
    // "sal" como palabra debería tener regla excludes para salsa
    expect(normalizeProductName('Salsa de tomate')).toBeNull();
  });

  it('no mapea mermelada de manzana (excludes mermelada)', () => {
    expect(normalizeProductName('Mermelada de Manzana')).toBeNull();
  });

  it('devuelve null para producto desconocido', () => {
    expect(normalizeProductName('Galletas de Chocolate Premium')).toBeNull();
  });

  it('es robusto contra caracteres especiales', () => {
    expect(normalizeProductName('  POLLO   ENTERO !!! ')).toBe('pollo_entero_kg');
  });
});
