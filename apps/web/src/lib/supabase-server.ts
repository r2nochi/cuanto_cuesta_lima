import { cookies } from 'next/headers';
import { createServerClient } from '@cuanto/supabase';

export async function createSupabaseServerClient() {
  const cookieStore = await cookies();
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL ?? '',
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '',
    {
      get: (name) => cookieStore.get(name)?.value,
      set: (name, value, options) => {
        try {
          cookieStore.set({ name, value, ...options });
        } catch {
          // En Server Components con SSG no podemos setear cookies; lo
          // ignoramos. El middleware refresca la sesión.
        }
      },
      remove: (name, options) => {
        try {
          cookieStore.set({ name, value: '', ...options, maxAge: 0 });
        } catch {
          // idem
        }
      },
    },
  );
}
