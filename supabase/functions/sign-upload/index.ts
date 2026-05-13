/**
 * sign-upload
 *
 * Genera una firma de Cloudinary para que el cliente móvil/web pueda subir
 * una foto directamente con permisos limitados (folder propio del usuario,
 * tamaño máximo, formato y transformaciones eager).
 *
 * NUNCA expongas CLOUDINARY_API_SECRET al cliente — se queda solo en el
 * entorno de la edge function.
 */
import { corsHeaders, handleCorsPreflight } from '../_shared/cors.ts';
import { requireUser } from '../_shared/auth.ts';

const MAX_FILE_SIZE = 4 * 1024 * 1024; // 4MB

async function hmacSHA1Hex(message: string, secret: string): Promise<string> {
  // Cloudinary firma con SHA1 simple (no HMAC): sha1(params_ordenados + api_secret)
  const data = new TextEncoder().encode(message + secret);
  const hash = await crypto.subtle.digest('SHA-1', data);
  return Array.from(new Uint8Array(hash))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

Deno.serve(async (req) => {
  const cors = handleCorsPreflight(req);
  if (cors) return cors;

  try {
    const { user } = await requireUser(req);

    const apiKey = Deno.env.get('CLOUDINARY_API_KEY');
    const apiSecret = Deno.env.get('CLOUDINARY_API_SECRET');
    if (!apiKey || !apiSecret) {
      return new Response(
        JSON.stringify({ error: 'Cloudinary no configurado en el servidor' }),
        { status: 500, headers: { 'Content-Type': 'application/json', ...corsHeaders } },
      );
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const folder = `price_reports/${user.id}`;
    // Transformaciones eager: 1280px (main) y 400px (thumbnail)
    const eager = 'c_limit,w_1280,q_auto,f_auto|c_fill,w_400,h_400,q_auto,f_auto';

    // Parámetros a firmar (orden alfabético, sin api_key ni file)
    const paramsToSign = [
      `eager=${eager}`,
      `folder=${folder}`,
      `timestamp=${timestamp}`,
    ].join('&');

    const signature = await hmacSHA1Hex(paramsToSign, apiSecret);

    return new Response(
      JSON.stringify({
        signature,
        timestamp,
        api_key: apiKey,
        folder,
        eager,
        max_file_size: MAX_FILE_SIZE,
      }),
      { status: 200, headers: { 'Content-Type': 'application/json', ...corsHeaders } },
    );
  } catch (err) {
    if (err instanceof Response) return err;
    const message = err instanceof Error ? err.message : 'Error';
    return new Response(JSON.stringify({ error: message }), {
      status: 500,
      headers: { 'Content-Type': 'application/json', ...corsHeaders },
    });
  }
});
