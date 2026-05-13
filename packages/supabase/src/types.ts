import type { LimaDistrict } from '@cuanto/shared';

export type ReportStatus = 'verified' | 'pending_verification' | 'rejected';
export type ReportSource = 'user' | 'scraper' | 'seed';
export type ProfileRole = 'citizen' | 'moderator' | 'admin';

// Tipos de vistas y RPCs se exportan desde queries.ts (derivados de Database).
// Este archivo se reserva para aliases UI-friendly si los necesitamos en el futuro.
export type DistrictName = LimaDistrict;
