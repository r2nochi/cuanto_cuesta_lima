import { createServerClient as createSsrServerClient, type CookieOptions } from '@supabase/ssr';
import type { Database } from './database.types';

export type CookieAdapter = {
  get: (name: string) => string | undefined;
  set: (name: string, value: string, options: CookieOptions) => void;
  remove: (name: string, options: CookieOptions) => void;
};

export function createServerClient(url: string, anonKey: string, cookies: CookieAdapter) {
  return createSsrServerClient<Database>(url, anonKey, {
    cookies: {
      get: cookies.get,
      set: cookies.set,
      remove: cookies.remove,
    },
  });
}
