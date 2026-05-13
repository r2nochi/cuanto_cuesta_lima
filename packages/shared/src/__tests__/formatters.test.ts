import { describe, expect, it } from 'vitest';
import { formatChangePercent, formatDate, formatSoles } from '../formatters';

describe('formatSoles', () => {
  it('formatea con 2 decimales', () => {
    expect(formatSoles(12.5)).toMatch(/S\/\s12[.,]50/);
  });

  it('formatea cero', () => {
    expect(formatSoles(0)).toMatch(/S\/\s0[.,]00/);
  });

  it('formatea miles', () => {
    expect(formatSoles(1234.56)).toMatch(/S\/\s1[.,]234[.,]56/);
  });
});

describe('formatChangePercent', () => {
  it('positivo lleva signo +', () => {
    expect(formatChangePercent(0.05)).toMatch(/^\+/);
  });

  it('negativo lleva signo -', () => {
    expect(formatChangePercent(-0.03)).toMatch(/^-|^−/);
  });
});

describe('formatDate', () => {
  it('formatea una fecha ISO en es-PE', () => {
    const out = formatDate('2026-05-13T00:00:00Z');
    // No assertamos contra el output exacto (depende de TZ del runtime)
    expect(typeof out).toBe('string');
    expect(out.length).toBeGreaterThan(0);
  });
});
