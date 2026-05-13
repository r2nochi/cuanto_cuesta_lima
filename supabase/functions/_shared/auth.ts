// deno-lint-ignore-file no-explicit-any
import { createClient, SupabaseClient } from 'jsr:@supabase/supabase-js@2';

/**
 * Construye un cliente Supabase usando el JWT del request — los queries
 * subsiguientes corren bajo el contexto del usuario autenticado (RLS aplica).
 */
export function getAuthedClient(req: Request): SupabaseClient<any, any, any> {
  const url = Deno.env.get('SUPABASE_URL') ?? '';
  const anon = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
  const authHeader = req.headers.get('Authorization') ?? '';
  return createClient(url, anon, {
    global: { headers: { Authorization: authHeader } },
    auth: { persistSession: false },
  });
}

/** Cliente service-role — bypassa RLS. Usar solo en edge functions de confianza. */
export function getServiceClient(): SupabaseClient<any, any, any> {
  const url = Deno.env.get('SUPABASE_URL') ?? '';
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
  return createClient(url, serviceKey, { auth: { persistSession: false } });
}

export async function requireUser(req: Request) {
  const client = getAuthedClient(req);
  const {
    data: { user },
    error,
  } = await client.auth.getUser();
  if (error || !user) {
    throw new Response(JSON.stringify({ error: 'No autenticado' }), {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    });
  }
  return { client, user };
}
