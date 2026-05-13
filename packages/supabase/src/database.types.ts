/**
 * Tipos del schema de la BD.
 *
 * NOTA: Estos tipos son un espejo manual del SQL en supabase/migrations/.
 * Una vez que conectes a un proyecto real, reemplaza este archivo con:
 *
 *   pnpm --filter @cuanto/supabase gen-types
 *
 * Mantener manualmente garantiza que el codebase typechee antes de tener
 * Supabase corriendo.
 */

export type Json = string | number | boolean | null | { [k: string]: Json | undefined } | Json[];

export type ReportStatus = 'verified' | 'pending_verification' | 'rejected';
export type ReportSource = 'user' | 'scraper' | 'seed';
export type ProfileRole = 'citizen' | 'moderator' | 'admin';
export type PlaceType =
  | 'mercado'
  | 'supermercado'
  | 'bodega'
  | 'grifo'
  | 'minimarket'
  | 'ambulante'
  | 'otro';
export type ProductUnit = 'kg' | 'und' | 'lt' | 'gal' | 'm3' | 'pasaje' | 'menu';

type EmptyUpdate = Record<string, never>;

export type Database = {
  __InternalSupabase: { PostgrestVersion: '13' };
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string;
          phone: string | null;
          home_district: string | null;
          points: number;
          reports_count: number;
          verified_reports_count: number;
          is_banned: boolean;
          role: ProfileRole;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          display_name: string;
          phone?: string | null;
          home_district?: string | null;
          role?: ProfileRole;
        };
        Update: {
          display_name?: string;
          phone?: string | null;
          home_district?: string | null;
          role?: ProfileRole;
          is_banned?: boolean;
        };
        Relationships: [];
      };
      product_categories: {
        Row: {
          slug: string;
          label_es: string;
          icon: string | null;
          display_order: number;
          active: boolean;
        };
        Insert: {
          slug: string;
          label_es: string;
          icon?: string | null;
          display_order?: number;
          active?: boolean;
        };
        Update: {
          slug?: string;
          label_es?: string;
          icon?: string | null;
          display_order?: number;
          active?: boolean;
        };
        Relationships: [];
      };
      products: {
        Row: {
          slug: string;
          category_slug: string;
          label_es: string;
          unit: ProductUnit;
          icon: string | null;
          display_order: number;
          active: boolean;
          created_at: string;
        };
        Insert: {
          slug: string;
          category_slug: string;
          label_es: string;
          unit: ProductUnit;
          icon?: string | null;
          display_order?: number;
          active?: boolean;
        };
        Update: {
          slug?: string;
          category_slug?: string;
          label_es?: string;
          unit?: ProductUnit;
          icon?: string | null;
          display_order?: number;
          active?: boolean;
        };
        Relationships: [];
      };
      districts: {
        Row: {
          id: number;
          name: string;
          geom: unknown | null;
          population: number | null;
          created_at: string;
        };
        Insert: { name: string; population?: number | null };
        Update: { name?: string; population?: number | null };
        Relationships: [];
      };
      places: {
        Row: {
          id: string;
          name: string;
          place_type: PlaceType;
          chain_slug: string | null;
          location: unknown;
          address_text: string | null;
          district: string | null;
          is_sponsored: boolean;
          sponsor_until: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          name: string;
          place_type: PlaceType;
          chain_slug?: string | null;
          location: unknown;
          address_text?: string | null;
          district?: string | null;
          is_sponsored?: boolean;
          sponsor_until?: string | null;
          created_by?: string | null;
        };
        Update: {
          name?: string;
          place_type?: PlaceType;
          chain_slug?: string | null;
          address_text?: string | null;
          district?: string | null;
          is_sponsored?: boolean;
          sponsor_until?: string | null;
        };
        Relationships: [];
      };
      price_reports: {
        Row: {
          id: string;
          reporter_id: string | null;
          source: ReportSource;
          scraper_chain: string | null;
          product_slug: string;
          place_id: string | null;
          price_soles: number;
          location: unknown;
          district: string | null;
          photo_url: string | null;
          photo_thumbnail_url: string | null;
          cloudinary_public_id: string | null;
          observed_at: string;
          status: ReportStatus;
          rejection_reason: string | null;
          corroborations: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          reporter_id?: string | null;
          source?: ReportSource;
          scraper_chain?: string | null;
          product_slug: string;
          place_id?: string | null;
          price_soles: number;
          location: unknown;
          photo_url?: string | null;
          photo_thumbnail_url?: string | null;
          cloudinary_public_id?: string | null;
          observed_at?: string;
        };
        Update: {
          status?: ReportStatus;
          rejection_reason?: string | null;
        };
        Relationships: [];
      };
      report_corroborations: {
        Row: { report_id: string; user_id: string; created_at: string };
        Insert: { report_id: string; user_id: string };
        Update: EmptyUpdate;
        Relationships: [];
      };
      user_baskets: {
        Row: { user_id: string; product_slug: string; added_at: string };
        Insert: { user_id: string; product_slug: string };
        Update: EmptyUpdate;
        Relationships: [];
      };
      admin_actions: {
        Row: {
          id: number;
          admin_id: string | null;
          action: string;
          target_table: string | null;
          target_id: string | null;
          payload: Json | null;
          created_at: string;
        };
        Insert: {
          admin_id?: string | null;
          action: string;
          target_table?: string | null;
          target_id?: string | null;
          payload?: Json | null;
        };
        Update: EmptyUpdate;
        Relationships: [];
      };
      geocoding_cache: {
        Row: {
          lat_round: number;
          lng_round: number;
          address_text: string | null;
          district: string | null;
          raw_response: Json | null;
          cached_at: string;
        };
        Insert: {
          lat_round: number;
          lng_round: number;
          address_text?: string | null;
          district?: string | null;
          raw_response?: Json | null;
        };
        Update: {
          address_text?: string | null;
          district?: string | null;
          raw_response?: Json | null;
        };
        Relationships: [];
      };
    };
    Views: {
      public_price_points: {
        Row: {
          id: string;
          product_slug: string;
          price_soles: number;
          district: string | null;
          source: ReportSource;
          scraper_chain: string | null;
          observed_at: string;
          photo_thumbnail_url: string | null;
          corroborations: number;
          lat: number;
          lng: number;
          place_id: string | null;
          place_name: string | null;
          place_type: PlaceType | null;
          chain_slug: string | null;
          is_sponsored: boolean | null;
        };
        Relationships: [];
      };
      price_medians_7d: {
        Row: {
          product_slug: string;
          district: string;
          median_price: number;
          sample_size: number;
          min_price: number;
          max_price: number;
          computed_at: string;
        };
        Relationships: [];
      };
      price_medians_lima_7d: {
        Row: {
          product_slug: string;
          median_price: number;
          sample_size: number;
          min_price: number;
          max_price: number;
          computed_at: string;
        };
        Relationships: [];
      };
      price_trends_weekly: {
        Row: {
          product_slug: string;
          district: string;
          week: string;
          median_price: number;
          sample_size: number;
        };
        Relationships: [];
      };
      coverage_by_district_7d: {
        Row: {
          district: string;
          reports_count: number;
          unique_products: number;
          user_reports: number;
          scraper_reports: number;
        };
        Relationships: [];
      };
    };
    Functions: {
      create_price_report: {
        Args: {
          p_product_slug: string;
          p_price_soles: number;
          p_lat: number;
          p_lng: number;
          p_photo_url: string;
          p_photo_thumbnail_url: string;
          p_cloudinary_public_id: string;
          p_place_id?: string | null;
          p_new_place_name?: string | null;
          p_new_place_type?: string | null;
          p_observed_at?: string | null;
        };
        Returns: string;
      };
      nearest_places: {
        Args: {
          p_lat: number;
          p_lng: number;
          p_radius_meters?: number;
          p_limit?: number;
        };
        Returns: Array<{
          id: string;
          name: string;
          place_type: PlaceType;
          chain_slug: string | null;
          address_text: string | null;
          district: string | null;
          distance_meters: number;
        }>;
      };
      basket_total_for_user: {
        Args: { p_user_id?: string };
        Returns: Array<{
          product_slug: string;
          median_price: number;
          source: 'district' | 'lima';
        }>;
      };
      upsert_district_geom: {
        Args: { p_name: string; p_geojson: Json };
        Returns: void;
      };
      is_admin: { Args: Record<string, never>; Returns: boolean };
      is_staff: { Args: Record<string, never>; Returns: boolean };
      is_active_user: { Args: Record<string, never>; Returns: boolean };
      refresh_price_matviews: { Args: Record<string, never>; Returns: void };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

export type Tables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Row'];
export type TableInsert<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Insert'];
export type Views<T extends keyof Database['public']['Views']> =
  Database['public']['Views'][T]['Row'];
export type RpcArgs<T extends keyof Database['public']['Functions']> =
  Database['public']['Functions'][T]['Args'];
export type RpcReturns<T extends keyof Database['public']['Functions']> =
  Database['public']['Functions'][T]['Returns'];
