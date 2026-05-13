/** Sistema de diseño sobrio. Inspirado en utilidades tipo Tailwind. */
export const colors = {
  bg: '#0F172A',
  surface: '#1E293B',
  card: '#FFFFFF',
  cardDark: '#1E293B',
  text: '#0F172A',
  textInverse: '#F8FAFC',
  textMuted: '#64748B',
  border: '#E2E8F0',
  primary: '#0EA5E9',
  primaryDark: '#0284C7',
  success: '#10B981',
  warning: '#F59E0B',
  danger: '#EF4444',
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
} as const;

export const radius = {
  sm: 6,
  md: 10,
  lg: 16,
  xl: 24,
  full: 9999,
} as const;

export const text = {
  xs: 12,
  sm: 14,
  base: 16,
  lg: 18,
  xl: 22,
  xxl: 28,
  huge: 36,
} as const;
