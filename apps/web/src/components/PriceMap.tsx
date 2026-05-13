'use client';
import { useEffect, useMemo, useState } from 'react';
import Map, { Marker, Popup, NavigationControl } from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';
import { LIMA_CENTER, formatSoles } from '@cuanto/shared';
import { getMapPoints, type PublicPricePoint } from '@cuanto/supabase';
import { getSupabaseBrowserClient } from '@/lib/supabase-browser';

type Props = { productSlug: string };

const STYLE =
  process.env.NEXT_PUBLIC_MAPLIBRE_STYLE_URL ?? 'https://tiles.openfreemap.org/styles/liberty';

export function PriceMap({ productSlug }: Props) {
  const supabase = getSupabaseBrowserClient();
  const [points, setPoints] = useState<PublicPricePoint[]>([]);
  const [selected, setSelected] = useState<PublicPricePoint | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      const { data } = await getMapPoints(supabase, { productSlug, limit: 800 });
      if (!cancelled) {
        setPoints(data ?? []);
        setLoading(false);
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [productSlug, supabase]);

  const median = useMemo(() => {
    if (points.length === 0) return null;
    const sorted = points.map((p) => p.price_soles).sort((a, b) => a - b);
    return sorted[Math.floor(sorted.length / 2)] ?? null;
  }, [points]);

  return (
    <div className="relative h-full w-full">
      {loading && (
        <div className="absolute z-10 m-3 rounded bg-white px-3 py-1 text-sm shadow">
          Cargando…
        </div>
      )}
      {!loading && median != null && (
        <div className="absolute z-10 m-3 rounded bg-white px-3 py-2 text-sm shadow">
          {points.length} reportes · mediana <b>{formatSoles(median)}</b>
        </div>
      )}
      <Map
        initialViewState={{
          longitude: LIMA_CENTER.lng,
          latitude: LIMA_CENTER.lat,
          zoom: 10,
        }}
        mapStyle={STYLE}
        style={{ width: '100%', height: '100%' }}
      >
        <NavigationControl position="top-right" />
        {points.map((p) => (
          <Marker
            key={p.id}
            longitude={p.lng}
            latitude={p.lat}
            anchor="bottom"
            onClick={(e) => {
              e.originalEvent.stopPropagation();
              setSelected(p);
            }}
          >
            <span
              style={{
                display: 'inline-block',
                width: 14,
                height: 14,
                borderRadius: '50%',
                background: pinColor(p.price_soles, median),
                border: '2px solid white',
                boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
                cursor: 'pointer',
              }}
            />
          </Marker>
        ))}
        {selected && (
          <Popup
            longitude={selected.lng}
            latitude={selected.lat}
            anchor="top"
            onClose={() => setSelected(null)}
            closeButton={true}
            closeOnClick={false}
          >
            <div className="text-sm">
              <div className="font-semibold">{selected.place_name ?? selected.district}</div>
              <div className="text-base font-bold text-primary">
                {formatSoles(selected.price_soles)}
              </div>
              <div className="text-xs text-ink-muted">
                {new Date(selected.observed_at).toLocaleDateString('es-PE')} · {selected.source}
              </div>
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${selected.lat},${selected.lng}`}
                target="_blank"
                rel="noreferrer noopener"
                className="mt-1 inline-block text-xs text-primary underline"
              >
                Cómo llegar
              </a>
            </div>
          </Popup>
        )}
      </Map>
    </div>
  );
}

function pinColor(price: number, median: number | null): string {
  if (median == null) return '#0EA5E9';
  if (price < median * 0.9) return '#10B981';
  if (price > median * 1.1) return '#EF4444';
  return '#F59E0B';
}
