'use server';
import { revalidatePath } from 'next/cache';
import { createSupabaseServerClient } from '@/lib/supabase-server';

async function requireStaff() {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error('Sin sesión');
  const { data: profile } = await supabase
    .from('profiles')
    .select('role,is_banned')
    .eq('id', user.id)
    .maybeSingle();
  if (!profile || profile.is_banned) throw new Error('No autorizado');
  if (profile.role !== 'admin' && profile.role !== 'moderator') throw new Error('No autorizado');
  return { supabase, role: profile.role };
}

export async function approveReport(reportId: string) {
  const { supabase } = await requireStaff();
  const { error } = await supabase
    .from('price_reports')
    .update({ status: 'verified', rejection_reason: null })
    .eq('id', reportId);
  if (error) throw error;
  revalidatePath('/admin/moderacion');
  revalidatePath('/admin/reportes');
}

export async function rejectReport(reportId: string, reason: string) {
  const { supabase } = await requireStaff();
  const { error } = await supabase
    .from('price_reports')
    .update({ status: 'rejected', rejection_reason: reason })
    .eq('id', reportId);
  if (error) throw error;
  revalidatePath('/admin/moderacion');
  revalidatePath('/admin/reportes');
}

export async function setReportStatusAction(
  reportId: string,
  status: 'verified' | 'pending_verification' | 'rejected',
  reason?: string,
) {
  const { supabase } = await requireStaff();
  const { error } = await supabase
    .from('price_reports')
    .update({ status, rejection_reason: reason ?? null })
    .eq('id', reportId);
  if (error) throw error;
  revalidatePath('/admin/reportes');
}

export async function setUserBanned(userId: string, banned: boolean) {
  const { supabase, role } = await requireStaff();
  if (role !== 'admin') throw new Error('Solo admin puede banear');
  const { error } = await supabase
    .from('profiles')
    .update({ is_banned: banned })
    .eq('id', userId);
  if (error) throw error;
  revalidatePath('/admin/usuarios');
}

export async function setUserRole(userId: string, newRole: 'citizen' | 'moderator' | 'admin') {
  const { supabase, role } = await requireStaff();
  if (role !== 'admin') throw new Error('Solo admin puede cambiar roles');
  const { error } = await supabase.from('profiles').update({ role: newRole }).eq('id', userId);
  if (error) throw error;
  revalidatePath('/admin/usuarios');
}

export async function toggleProductActive(slug: string, active: boolean) {
  const { supabase, role } = await requireStaff();
  if (role !== 'admin') throw new Error('Solo admin');
  const { error } = await supabase.from('products').update({ active }).eq('slug', slug);
  if (error) throw error;
  revalidatePath('/admin/productos');
}

export async function setPlaceSponsored(
  placeId: string,
  sponsored: boolean,
  until?: string | null,
) {
  const { supabase, role } = await requireStaff();
  if (role !== 'admin') throw new Error('Solo admin');
  const { error } = await supabase
    .from('places')
    .update({ is_sponsored: sponsored, sponsor_until: until ?? null })
    .eq('id', placeId);
  if (error) throw error;
  revalidatePath('/admin/lugares');
}
