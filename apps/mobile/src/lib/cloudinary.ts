/**
 * Cliente para subir fotos a Cloudinary usando signed upload firmado por la
 * Edge Function `sign-upload`. NUNCA pongas API_SECRET en el cliente.
 */
import { supabase } from './supabase';

const CLOUD_NAME = process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME ?? '';
const UPLOAD_URL = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`;

type SignResponse = {
  signature: string;
  timestamp: number;
  api_key: string;
  folder: string;
  eager?: string;
};

export type UploadedImage = {
  publicId: string;
  url: string;
  thumbnailUrl: string;
  width: number;
  height: number;
};

export async function uploadReportPhoto(localUri: string): Promise<UploadedImage> {
  if (!CLOUD_NAME) {
    throw new Error('EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME no configurado');
  }

  // 1) Pedir firma a la edge function
  const { data, error } = await supabase.functions.invoke<SignResponse>('sign-upload', {});
  if (error || !data) throw error ?? new Error('No se pudo obtener firma de upload');

  // 2) Construir FormData
  const form = new FormData();
  // React Native acepta { uri, type, name } como Blob-like
  form.append('file', {
    uri: localUri,
    type: 'image/jpeg',
    name: 'report.jpg',
  } as unknown as Blob);
  form.append('api_key', data.api_key);
  form.append('timestamp', String(data.timestamp));
  form.append('signature', data.signature);
  form.append('folder', data.folder);
  if (data.eager) form.append('eager', data.eager);

  const res = await fetch(UPLOAD_URL, { method: 'POST', body: form });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Cloudinary respondió ${res.status}: ${body}`);
  }

  const json = (await res.json()) as {
    public_id: string;
    secure_url: string;
    eager?: Array<{ secure_url: string }>;
    width: number;
    height: number;
  };

  return {
    publicId: json.public_id,
    url: json.secure_url,
    thumbnailUrl: json.eager?.[0]?.secure_url ?? json.secure_url,
    width: json.width,
    height: json.height,
  };
}
