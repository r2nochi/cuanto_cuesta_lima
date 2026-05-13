'use client';
import { useEffect, useMemo, useState } from 'react';
import Map, { NavigationControl } from 'react-map-gl/maplibre';
import DeckGL from '@deck.gl/react';
import { HeatmapLayer } from '@deck.gl/aggregation-layers';
import 'maplibre-gl/dist/maplibre-gl.css';
import { LIMA_CENTER } from '@cuanto/shared';
import { getSupabaseBrowserClient } from '@/lib/supabase-browser';

const STYLE =
  process.env.NEXT_PUBLIC_MAPLIBRE_STYLE_URL ?? 'https://tiles.openfreemap.org/styles/liberty';

type Point = { lng: number; lat: number; weight: number };

const INITIAL_VIEW = {
  longitude: LIMA_CENTER.lng,
  latitude: LIMA_CENTER.lat,
  zoom: 10,
  pitch: 0,
  bearing: 0,
};

export function CoverageHeatmap({ daysBack }: { daysBack: number }) {
  const supabase = getSupabaseBrowserClient();
  const [points, setPoints] = useState<Point[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      const since = new Date(Date.now() - daysBack * 86_400_000).toISOString();
      const { data } = await supabase
        .from('public_price_points')
        .select('lat,lng')
        .gte('observed_at', since)
        .limit(10000);
      if (cancelled) return;
      setPoints((data ?? []).map((p) => ({ lat: p.lat, lng: p.lng, weight: 1 })));
      setLoading(false);
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [daysBack, supabase]);

  const layer = useMemo(
    () =>
      new HeatmapLayer<Point>({
        id: 'reports-heatmap',
        data: points,
        getPosition: (p) => [p.lng, p.lat],
        getWeight: (p) => p.weight,
        radiusPixels: 40,
        intensity: 1,
        threshold: 0.05,
        aggregation: 'SUM',
      }),
    [points],
  );

  return (
    <div className="relative h-[520px] w-full overflow-hidden rounded-2xl border border-slate-200">
      {loading && (
        <div className="absolute z-10 m-3 rounded bg-white px-3 py-1 text-xs shadow">
          Cargando {points.length || ''} puntos…
        </div>
      )}
      {!loading && (
        <div className="absolute z-10 m-3 rounded bg-white px-3 py-1 text-xs shadow">
          {points.length.toLocaleString('es-PE')} reportes en últimos {daysBack} días
        </div>
      )}
      <DeckGL
        initialViewState={INITIAL_VIEW}
        controller={true}
        layers={[layer]}
        style={{ position: 'absolute', inset: '0' }}
      >
        <Map mapStyle={STYLE} reuseMaps>
          <NavigationControl position="top-right" />
        </Map>
      </DeckGL>
    </div>
  );
}
