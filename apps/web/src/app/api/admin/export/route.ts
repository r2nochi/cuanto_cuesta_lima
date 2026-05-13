import { NextResponse, type NextRequest } from 'next/server';
import { PRODUCTS } from '@cuanto/shared';
import { createSupabaseServerClient } from '@/lib/supabase-server';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new NextResponse('No autorizado', { status: 401 });

  const { data: profile } = await supabase
    .from('profiles')
    .select('role,is_banned')
    .eq('id', user.id)
    .maybeSingle();
  if (!profile || profile.is_banned || (profile.role !== 'admin' && profile.role !== 'moderator')) {
    return new NextResponse('No autorizado', { status: 403 });
  }

  const { searchParams } = new URL(request.url);
  const monthStr = searchParams.get('month');
  const category = searchParams.get('category');
  const district = searchParams.get('district');

  if (!monthStr || !/^\d{4}-\d{2}$/.test(monthStr)) {
    return new NextResponse('Mes inválido', { status: 400 });
  }
  const [yearStr, mStr] = monthStr.split('-') as [string, string];
  const year = Number(yearStr);
  const month = Number(mStr);
  const from = new Date(Date.UTC(year, month - 1, 1)).toISOString();
  const to = new Date(Date.UTC(year, month, 1)).toISOString();

  const productSlugs =
    category != null
      ? PRODUCTS.filter((p) => p.category_slug === category).map((p) => p.slug)
      : null;

  let q = supabase
    .from('price_reports')
    .select('observed_at,product_slug,price_soles,district,source,scraper_chain,corroborations,place_id')
    .eq('status', 'verified')
    .gte('observed_at', from)
    .lt('observed_at', to)
    .order('observed_at')
    .limit(50000);

  if (productSlugs) q = q.in('product_slug', productSlugs);
  if (district) q = q.eq('district', district);

  const { data, error } = await q;
  if (error) return new NextResponse(error.message, { status: 500 });

  const rows = data ?? [];
  const header = [
    'observed_at',
    'product_slug',
    'price_soles',
    'district',
    'source',
    'scraper_chain',
    'corroborations',
    'place_id',
  ];
  const csvLines = [header.join(',')];
  for (const r of rows) {
    csvLines.push(
      [
        r.observed_at,
        r.product_slug,
        r.price_soles,
        csvEscape(r.district ?? ''),
        r.source,
        csvEscape(r.scraper_chain ?? ''),
        r.corroborations,
        r.place_id ?? '',
      ].join(','),
    );
  }
  const body = csvLines.join('\n');
  const filename = `cuanto-cuesta_${monthStr}${category ? `_${category}` : ''}${district ? `_${district.replace(/\s+/g, '-')}` : ''}.csv`;

  // Audit log
  await supabase.from('admin_actions').insert({
    admin_id: user.id,
    action: 'export_csv',
    target_table: 'price_reports',
    payload: { month: monthStr, category, district, count: rows.length },
  });

  return new NextResponse(body, {
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  });
}

function csvEscape(v: string): string {
  if (v.includes(',') || v.includes('"') || v.includes('\n')) {
    return `"${v.replace(/"/g, '""')}"`;
  }
  return v;
}
