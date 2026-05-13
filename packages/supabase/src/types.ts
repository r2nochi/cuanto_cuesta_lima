import type { LimaDistrict } from '@cuanto/shared';

export type ReportStatus = 'verified' | 'pending_verification' | 'rejected';
export type ReportSource = 'user' | 'scraper' | 'seed';
export type ProfileRole = 'citizen' | 'moderator' | 'admin';

export type PublicPricePoint = {
  id: string;
  product_slug: string;
  price_soles: number;
  district: LimaDistrict;
  source: ReportSource;
  observed_at: string;
  lat: number;
  lng: number;
  place_name: string | null;
  place_type: string | null;
  chain_slug: string | null;
};

export type PriceMedian = {
  product_slug: string;
  district: LimaDistrict;
  median_price: number;
  sample_size: number;
  min_price: number;
  max_price: number;
  computed_at: string;
};
