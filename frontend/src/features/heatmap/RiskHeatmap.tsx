import { useCallback, useEffect, useMemo, useState } from 'react';
import Map, { Layer, Source } from 'react-map-gl';
import type { Map as MapboxMap, MapLayerMouseEvent } from 'mapbox-gl';
import { Page, PageHeader } from '@/components/layout/PageHeader';
import { Segmented } from '@/components/ui/Segmented';
import { TierBadge } from '@/components/ui/TierBadge';
import { Panel } from '@/components/ui/Panel';
import { DataState } from '@/components/ui/states';
import { SkeletonLines } from '@/components/ui/Skeleton';
import { MapTokenMissing } from '@/features/globe/MapTokenMissing';
import {
  HAS_TOKEN,
  MAPBOX_TOKEN,
  applyAtmosphere,
  forceEnglishLabels,
  styleForTheme,
} from '@/features/globe/mapConfig';
import { corridorPolygons, heatPoints } from '@/features/globe/geojson';
import { useCorridorRisks, useHeatmap, useIncidents } from '@/hooks/queries';
import { CORRIDORS } from '@/mocks/data/corridors';
import { useThemeStore } from '@/store/themeStore';
import { useChartTokens, chartTokens } from '@/lib/chartTokens';
import { tierForScore, tierMeta, tierColor } from '@/lib/riskTiers';
import { cn } from '@/lib/cn';
import type { FeatureCollection, Point } from 'geojson';
import type { CorridorRisk, RiskTier } from '@/types';

const RANGES = [
  { value: '24h', label: '24H' },
  { value: '7d', label: '7D' },
  { value: '30d', label: '30D' },
] as const;
type Range = (typeof RANGES)[number]['value'];

interface LayerVisibility {
  heat: boolean;
  outlines: boolean;
  chokepoints: boolean;
}

/**
 * Cross-corridor Risk Heatmap — operational three-column command surface.
 *
 * Left rail   : time range + corridor filter + layer toggles + legend
 * Center      : Mapbox globe with heat/outline/chokepoint layers
 * Right rail  : KPI strip, corridor watchlist (click = focus), incident feed
 *
 * All visualization logic (heat expression, geojson helpers, mapbox engine)
 * is preserved from the previous implementation. Only layout, interaction,
 * and state affordances are refined.
 */
export function RiskHeatmap() {
  const [range, setRange] = useState<Range>('7d');
  const [layers, setLayers] = useState<LayerVisibility>({ heat: true, outlines: true, chokepoints: true });
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set(CORRIDORS.map((c) => c.id)));
  const [focused, setFocused] = useState<string | null>(null);
  const [hovered, setHovered] = useState<{ id: string; x: number; y: number } | null>(null);
  const [mapReady, setMapReady] = useState(false);

  const theme = useThemeStore((s) => s.theme);
  const t = useChartTokens();
  const risks = useCorridorRisks();
  const heat = useHeatmap(range);
  const incidents = useIncidents();

  // ------ heat ramp (theme-correct, shared with legend) --------------------
  const ramp = t.tierRamp;
  const rampFaint = chartTokens(0.6).tierRamp;
  const heatColor = useMemo(
    () => [
      'interpolate', ['linear'], ['heatmap-density'],
      0, 'rgba(0,0,0,0)',
      0.15, rampFaint[0],
      0.4, ramp[1],
      0.65, ramp[2],
      0.9, ramp[3],
    ],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ramp, rampFaint],
  );
  const legendGradient = `linear-gradient(90deg,${ramp[0]},${ramp[1]},${ramp[2]},${ramp[3]})`;

  // ------ per-range hazard aggregation ------------------------------------
  const hazardByCorridor = useMemo(() => {
    const cells = heat.data ?? [];
    const acc: Record<string, { sum: number; n: number }> = {};
    cells.forEach((c) => {
      acc[c.corridorId] = acc[c.corridorId] ?? { sum: 0, n: 0 };
      acc[c.corridorId].sum += c.hazardScore;
      acc[c.corridorId].n += 1;
    });
    const out: Record<string, number> = {};
    for (const [id, v] of Object.entries(acc)) out[id] = Math.round(v.sum / v.n);
    (risks.data ?? []).forEach((r) => {
      if (out[r.corridorId] == null) out[r.corridorId] = r.hazardScore;
    });
    return out;
  }, [heat.data, risks.data]);

  // ------ filtered layers -------------------------------------------------
  const activeCorridors = useMemo(
    () => CORRIDORS.filter((c) => selectedIds.has(c.id)),
    [selectedIds],
  );
  const activeRisks = useMemo(
    () => (risks.data ?? []).filter((r) => selectedIds.has(r.corridorId)),
    [risks.data, selectedIds],
  );

  const heatGeo = useMemo(
    () => heatPoints(activeCorridors, hazardByCorridor),
    [activeCorridors, hazardByCorridor],
  );
  const corridorGeo = useMemo(
    () => corridorPolygons(activeCorridors, activeRisks),
    [activeCorridors, activeRisks],
  );
  const chokepointGeo: FeatureCollection<Point> = useMemo(
    () => ({
      type: 'FeatureCollection',
      features: activeCorridors.map((c) => {
        const r = activeRisks.find((x) => x.corridorId === c.id);
        const tier = r?.riskTier ?? tierForScore(hazardByCorridor[c.id] ?? 70);
        return {
          type: 'Feature',
          properties: {
            corridorId: c.id,
            name: c.chokepoint,
            color: tierColor(tier),
            hazard: hazardByCorridor[c.id] ?? 70,
          },
          geometry: { type: 'Point', coordinates: [c.lon, c.lat] },
        };
      }),
    }),
    [activeCorridors, activeRisks, hazardByCorridor],
  );

  // ------ mapbox handlers --------------------------------------------------
  const onLoad = useCallback((e: { target: MapboxMap }) => {
    forceEnglishLabels(e.target);
    applyAtmosphere(e.target, useThemeStore.getState().theme);
    e.target.on('style.load', () => {
      forceEnglishLabels(e.target);
      applyAtmosphere(e.target, useThemeStore.getState().theme);
    });
    setMapReady(true);
  }, []);

  const onMapMove = useCallback((e: MapLayerMouseEvent) => {
    const f = e.features?.[0];
    if (f?.properties?.corridorId) {
      const id = String(f.properties.corridorId);
      setHovered({ id, x: e.point.x, y: e.point.y });
      e.target.getCanvas().style.cursor = 'pointer';
    } else {
      setHovered(null);
      e.target.getCanvas().style.cursor = '';
    }
  }, []);

  const onMapClick = useCallback((e: MapLayerMouseEvent) => {
    const f = e.features?.[0];
    if (f?.properties?.corridorId) {
      const id = String(f.properties.corridorId);
      setFocused((prev) => (prev === id ? null : id));
    }
  }, []);

  // Escape clears focus
  useEffect(() => {
    const onKey = (ev: KeyboardEvent) => {
      if (ev.key === 'Escape') { setFocused(null); setHovered(null); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // ------ derived KPIs -----------------------------------------------------
  const kpis = useMemo(() => {
    const rs = risks.data ?? [];
    const shown = rs.filter((r) => selectedIds.has(r.corridorId));
    const scored = shown.length ? shown : rs;
    const avg = scored.length
      ? Math.round(scored.reduce((s, r) => s + r.hazardScore, 0) / scored.length)
      : 0;
    const crisis = scored.filter((r) => r.riskTier === 'critical_crisis').length;
    const disruption = scored.filter((r) => r.riskTier === 'significant_disruption').length;
    const vessels = scored.reduce((s, r) => s + r.vesselsAffected, 0);
    return { avg, crisis, disruption, vessels, monitored: scored.length };
  }, [risks.data, selectedIds]);

  const hoveredRisk = hovered ? (risks.data ?? []).find((r) => r.corridorId === hovered.id) : null;

  // ------ token-missing fallback ------------------------------------------
  if (!HAS_TOKEN) {
    return (
      <Page>
        <PageHeader eyebrow="Cross-corridor · Geospatial" title="Risk Heatmap" />
        <div className="h-[70vh]"><MapTokenMissing /></div>
      </Page>
    );
  }

  const interactiveLayers = ['heat-corridor-fill', 'heat-choke-halo', 'heat-choke-dot'];

  return (
    <Page>
      <PageHeader eyebrow="Cross-corridor · Geospatial" title="Risk Heatmap">
        <div className="hidden font-mono text-2xs uppercase tracking-wider text-mute sm:flex sm:items-center sm:gap-2">
          <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-tier-optimal" aria-hidden />
          Feed live · fused hazard model
        </div>
        <Segmented options={RANGES} value={range} onChange={setRange} ariaLabel="Time range" />
      </PageHeader>

      <div className="grid gap-4 xl:grid-cols-[280px_minmax(0,1fr)_340px] lg:grid-cols-[240px_minmax(0,1fr)]">
        {/* ================= LEFT RAIL ================= */}
        <aside className="flex flex-col gap-4">
          <Panel title="Corridors" bodyClassName="p-3">
            <DataState
              isLoading={risks.isLoading}
              isError={risks.isError}
              data={risks.data}
              onRetry={() => risks.refetch()}
              loading={<SkeletonLines rows={4} />}
              errorMessage="Corridor feed unavailable."
            >
              {(rs) => (
                <div className="space-y-1">
                  <FilterAllToggle
                    total={rs.length}
                    selected={selectedIds.size}
                    onAll={() => setSelectedIds(new Set(rs.map((r) => r.corridorId)))}
                    onNone={() => setSelectedIds(new Set())}
                  />
                  {rs.map((r) => (
                    <CorridorFilterRow
                      key={r.corridorId}
                      risk={r}
                      selected={selectedIds.has(r.corridorId)}
                      focused={focused === r.corridorId}
                      onToggle={() => {
                        setSelectedIds((prev) => {
                          const next = new Set(prev);
                          if (next.has(r.corridorId)) next.delete(r.corridorId);
                          else next.add(r.corridorId);
                          return next;
                        });
                      }}
                      onFocus={() => setFocused((p) => (p === r.corridorId ? null : r.corridorId))}
                    />
                  ))}
                </div>
              )}
            </DataState>
          </Panel>

          <Panel title="Layers" bodyClassName="p-3">
            <div className="space-y-1">
              <LayerToggle label="Hazard density" active={layers.heat} onChange={(v) => setLayers((l) => ({ ...l, heat: v }))} />
              <LayerToggle label="Corridor outlines" active={layers.outlines} onChange={(v) => setLayers((l) => ({ ...l, outlines: v }))} />
              <LayerToggle label="Chokepoint markers" active={layers.chokepoints} onChange={(v) => setLayers((l) => ({ ...l, chokepoints: v }))} />
            </div>
          </Panel>

          <Panel title="Legend" bodyClassName="p-3">
            <p className="eyebrow mb-1.5">Hazard density · {range.toUpperCase()}</p>
            <div className="h-2 w-full rounded-full" style={{ background: legendGradient }} />
            <div className="mt-1.5 flex justify-between font-mono text-[10px] uppercase tracking-wider text-mute">
              <span>Optimal</span><span>Crisis</span>
            </div>
            <div className="mt-3 space-y-1">
              {(['optimal','early_friction','significant_disruption','critical_crisis'] as RiskTier[]).map((tier) => {
                const m = tierMeta(tier);
                return (
                  <div key={tier} className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="inline-block h-2 w-2 rounded-full" style={{ background: tierColor(tier) }} aria-hidden />
                      <span className="truncate font-mono text-2xs uppercase tracking-wider text-ink">{m.label}</span>
                    </div>
                    <span className="font-mono text-2xs tabular-nums text-mute">{m.min}–{m.max}</span>
                  </div>
                );
              })}
            </div>
          </Panel>
        </aside>

        {/* ================= CENTER : MAP ================= */}
        <div className="relative h-[72vh] min-h-[520px] overflow-hidden rounded-sm border border-rule bg-abyss">
          {!mapReady && (
            <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center">
              <div className="rounded-sm border border-hairline bg-hull/70 px-4 py-2 font-mono text-2xs uppercase tracking-wider text-mute backdrop-blur">
                Acquiring satellite tiles…
              </div>
            </div>
          )}
          <Map
            mapboxAccessToken={MAPBOX_TOKEN}
            initialViewState={{ longitude: 58, latitude: 20, zoom: 3 }}
            projection={{ name: 'globe' }}
            mapStyle={styleForTheme(theme)}
            onLoad={onLoad}
            onMouseMove={onMapMove}
            onMouseLeave={() => setHovered(null)}
            onClick={onMapClick}
            interactiveLayerIds={interactiveLayers}
            attributionControl={false}
            style={{ position: 'absolute', inset: 0 }}
          >
            {layers.heat && (
              <Source id="heat" type="geojson" data={heatGeo}>
                <Layer
                  id="risk-heat"
                  type="heatmap"
                  paint={{
                    'heatmap-weight': ['get', 'weight'],
                    'heatmap-intensity': 1.1,
                    'heatmap-radius': 42,
                    'heatmap-opacity': 0.82,
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any
                    'heatmap-color': heatColor as any,
                  }}
                />
              </Source>
            )}

            {layers.outlines && (
              <Source id="heat-corridors" type="geojson" data={corridorGeo}>
                <Layer
                  id="heat-corridor-fill"
                  type="fill"
                  paint={{
                    'fill-color': ['get', 'color'],
                    'fill-opacity': [
                      'case',
                      ['==', ['get', 'corridorId'], focused ?? ''], 0.28,
                      ['==', ['get', 'corridorId'], hovered?.id ?? ''], 0.18,
                      0.06,
                    ],
                  }}
                />
                <Layer
                  id="heat-corridor-line"
                  type="line"
                  paint={{
                    'line-color': ['get', 'color'],
                    'line-width': [
                      'case',
                      ['==', ['get', 'corridorId'], focused ?? ''], 2.6,
                      ['==', ['get', 'corridorId'], hovered?.id ?? ''], 2,
                      1.2,
                    ],
                    'line-opacity': 0.9,
                  }}
                />
              </Source>
            )}

            {layers.chokepoints && (
              <Source id="heat-chokepoints" type="geojson" data={chokepointGeo}>
                <Layer
                  id="heat-choke-halo"
                  type="circle"
                  paint={{
                    'circle-radius': 14,
                    'circle-color': ['get', 'color'],
                    'circle-opacity': 0.18,
                    'circle-stroke-color': ['get', 'color'],
                    'circle-stroke-width': 1,
                    'circle-stroke-opacity': 0.55,
                  }}
                />
                <Layer
                  id="heat-choke-dot"
                  type="circle"
                  paint={{
                    'circle-radius': [
                      'case',
                      ['==', ['get', 'corridorId'], focused ?? ''], 6,
                      4,
                    ],
                    'circle-color': ['get', 'color'],
                    'circle-stroke-color': 'rgba(255,255,255,0.9)',
                    'circle-stroke-width': 1,
                  }}
                />
              </Source>
            )}
          </Map>

          {/* KPI strip — top-left */}
          <div className="pointer-events-auto absolute left-4 top-4 flex gap-2">
            <MapChip label="Monitored" value={`${kpis.monitored}`} />
            <MapChip label="Avg hazard" value={`${kpis.avg}`} accentColor={tierColor(tierForScore(kpis.avg))} />
            <MapChip label="Crisis" value={`${kpis.crisis}`} accentColor={tierColor('critical_crisis')} />
            <MapChip label="Disrupt" value={`${kpis.disruption}`} accentColor={tierColor('significant_disruption')} />
            <MapChip label="Vessels dev." value={`${kpis.vessels}`} />
          </div>

          {/* Focus badge — top-right */}
          {focused && (
            <button
              onClick={() => setFocused(null)}
              className="pointer-events-auto absolute right-4 top-4 flex items-center gap-2 rounded-sm border border-signal/50 bg-hull/85 px-3 py-1.5 font-mono text-2xs uppercase tracking-wider text-signal backdrop-blur transition-colors hover:bg-hull"
            >
              <span className="h-1.5 w-1.5 rounded-full bg-signal" aria-hidden />
              Focused · {CORRIDORS.find((c) => c.id === focused)?.name ?? focused}
              <span aria-hidden>✕</span>
            </button>
          )}

          {/* Hover tooltip */}
          {hovered && hoveredRisk && (
            <div
              className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full rounded-sm border border-hairline bg-hull/95 px-3 py-2 shadow-e1 backdrop-blur"
              style={{ left: hovered.x, top: hovered.y - 12 }}
            >
              <p className="font-display text-2xs font-semibold text-ink">{hoveredRisk.name}</p>
              <div className="mt-1 flex items-center gap-2">
                <span className="font-mono text-lg tabular-nums leading-none" style={{ color: tierColor(hoveredRisk.riskTier) }}>
                  {hoveredRisk.hazardScore}
                </span>
                <TierBadge tier={hoveredRisk.riskTier} short />
              </div>
              <p className="mt-1 font-mono text-[10px] text-mute">{hoveredRisk.vesselsAffected} vessel{hoveredRisk.vesselsAffected === 1 ? '' : 's'} deviating</p>
            </div>
          )}

          {/* Empty selection overlay */}
          {selectedIds.size === 0 && (
            <div className="pointer-events-auto absolute inset-x-4 bottom-4 rounded-sm border border-tier-friction/40 bg-hull/90 px-4 py-3 text-center backdrop-blur">
              <p className="font-display text-xs text-ink">No corridors selected</p>
              <p className="mt-0.5 font-mono text-2xs uppercase tracking-wider text-mute">
                Enable at least one corridor from the left rail to render the hazard field.
              </p>
            </div>
          )}
        </div>

        {/* ================= RIGHT RAIL ================= */}
        <aside className="hidden flex-col gap-4 xl:flex">
          <Panel
            title="Corridor Watchlist"
            ribbon={{ feed: 'LIVE', updatedAt: risks.dataUpdatedAt ? new Date(risks.dataUpdatedAt).toISOString() : undefined }}
            bodyClassName="p-3"
          >
            <DataState
              isLoading={risks.isLoading}
              isError={risks.isError}
              data={risks.data}
              onRetry={() => risks.refetch()}
              loading={<SkeletonLines rows={4} />}
              errorMessage="Corridor watchlist unavailable."
            >
              {(rs) => {
                const ordered = [...rs].sort((a, b) => a.hazardScore - b.hazardScore);
                return (
                  <ul className="space-y-1.5">
                    {ordered.map((r) => (
                      <WatchlistRow
                        key={r.corridorId}
                        risk={r}
                        focused={focused === r.corridorId}
                        muted={!selectedIds.has(r.corridorId)}
                        onClick={() => setFocused((p) => (p === r.corridorId ? null : r.corridorId))}
                      />
                    ))}
                  </ul>
                );
              }}
            </DataState>
          </Panel>

          <Panel title="Incident Feed" bodyClassName="p-3">
            <DataState
              isLoading={incidents.isLoading}
              isError={incidents.isError}
              data={incidents.data}
              onRetry={() => incidents.refetch()}
              loading={<SkeletonLines rows={3} />}
              isEmpty={(d) => d.length === 0}
              errorMessage="Incident feed offline."
            >
              {(list) => (
                <ul className="space-y-2">
                  {list.slice(0, 6).map((i) => (
                    <li key={i.id} className="rounded-sm border border-hairline bg-abyss/40 px-2.5 py-1.5">
                      <div className="flex items-center gap-1.5">
                        <span
                          className={cn(
                            'h-1.5 w-1.5 rounded-full',
                            i.level === 'error' ? 'bg-tier-crisis' : i.level === 'warn' ? 'bg-tier-friction' : 'bg-tier-optimal',
                          )}
                          aria-hidden
                        />
                        <span className="font-mono text-[10px] uppercase tracking-wider text-mute">{i.source}</span>
                        <span className="ml-auto font-mono text-[10px] tabular-nums text-mute">
                          {new Date(i.at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                      <p className="mt-0.5 text-2xs text-ink">{i.message}</p>
                    </li>
                  ))}
                </ul>
              )}
            </DataState>
          </Panel>
        </aside>
      </div>
    </Page>
  );
}

/* ============================ subcomponents ============================ */

function FilterAllToggle({
  total, selected, onAll, onNone,
}: { total: number; selected: number; onAll: () => void; onNone: () => void }) {
  return (
    <div className="mb-2 flex items-center justify-between border-b border-hairline/70 pb-2">
      <span className="font-mono text-2xs uppercase tracking-wider text-mute tabular-nums">
        {selected}/{total} shown
      </span>
      <div className="flex gap-1">
        <button
          onClick={onAll}
          className="rounded-[3px] border border-hairline px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-mute transition-colors hover:border-signal hover:text-signal focus-visible:outline focus-visible:outline-2 focus-visible:outline-signal"
        >
          All
        </button>
        <button
          onClick={onNone}
          className="rounded-[3px] border border-hairline px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-mute transition-colors hover:border-signal hover:text-signal focus-visible:outline focus-visible:outline-2 focus-visible:outline-signal"
        >
          None
        </button>
      </div>
    </div>
  );
}

function CorridorFilterRow({
  risk, selected, focused, onToggle, onFocus,
}: {
  risk: CorridorRisk;
  selected: boolean;
  focused: boolean;
  onToggle: () => void;
  onFocus: () => void;
}) {
  const c = tierColor(risk.riskTier);
  return (
    <div
      className={cn(
        'group flex items-center gap-2 rounded-sm border px-2 py-1.5 transition-colors',
        focused ? 'border-signal/60 bg-signal/5' : 'border-transparent hover:border-hairline hover:bg-abyss/40',
        !selected && 'opacity-50',
      )}
    >
      <label className="flex flex-1 cursor-pointer items-center gap-2">
        <input
          type="checkbox"
          checked={selected}
          onChange={onToggle}
          aria-label={`Toggle ${risk.name}`}
          className="h-3 w-3 accent-signal"
        />
        <span
          className="h-2 w-2 shrink-0 rounded-full"
          style={{ background: c }}
          aria-hidden
        />
        <span className="min-w-0 flex-1 truncate font-display text-2xs font-semibold text-ink">
          {risk.name.replace(/^Strait of /, '')}
        </span>
      </label>
      <button
        onClick={onFocus}
        title="Focus on map"
        aria-label={`Focus ${risk.name}`}
        className="rounded-[3px] px-1 py-0.5 font-mono text-[10px] tabular-nums text-mute transition-colors hover:text-signal focus-visible:outline focus-visible:outline-2 focus-visible:outline-signal"
        style={{ color: c }}
      >
        {risk.hazardScore}
      </button>
    </div>
  );
}

function LayerToggle({
  label, active, onChange,
}: { label: string; active: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex cursor-pointer items-center justify-between rounded-sm px-1.5 py-1.5 transition-colors hover:bg-abyss/40">
      <span className="font-mono text-2xs uppercase tracking-wider text-ink">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={active}
        aria-label={label}
        onClick={() => onChange(!active)}
        className={cn(
          'relative h-4 w-8 rounded-full border transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-signal',
          active ? 'border-signal/60 bg-signal/30' : 'border-hairline bg-void/60',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 h-2.5 w-2.5 rounded-full transition-transform',
            active ? 'left-0.5 translate-x-4 bg-signal' : 'left-0.5 bg-mute',
          )}
        />
      </button>
    </label>
  );
}

function WatchlistRow({
  risk, focused, muted, onClick,
}: {
  risk: CorridorRisk;
  focused: boolean;
  muted: boolean;
  onClick: () => void;
}) {
  const c = tierColor(risk.riskTier);
  return (
    <li>
      <button
        onClick={onClick}
        className={cn(
          'group flex w-full items-center gap-3 rounded-sm border px-2.5 py-2 text-left transition-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-signal',
          focused ? 'border-signal/60 bg-signal/5 shadow-glow' : 'border-hairline hover:border-signal/40 hover:bg-abyss/40',
          muted && 'opacity-45',
        )}
      >
        <span
          className="h-8 w-1 shrink-0 rounded-full"
          style={{ background: c }}
          aria-hidden
        />
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-2xs font-semibold text-ink">{risk.name}</p>
          <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-mute">
            {risk.vesselsAffected} vessel{risk.vesselsAffected === 1 ? '' : 's'} deviating
          </p>
        </div>
        <div className="text-right">
          <p className="font-mono text-base leading-none tabular-nums" style={{ color: c }}>
            {risk.hazardScore}
          </p>
          <p className="mt-0.5 font-mono text-[9px] uppercase tracking-wider" style={{ color: c }}>
            {tierMeta(risk.riskTier).short}
          </p>
        </div>
      </button>
    </li>
  );
}

function MapChip({
  label, value, accentColor,
}: { label: string; value: string; accentColor?: string }) {
  return (
    <div className="rounded-sm border border-rule-hi bg-hull/92 px-3 py-2 shadow-e1 backdrop-blur">
      <p className="font-mono text-[9px] uppercase tracking-wider text-haze">{label}</p>
      <p
        className="mt-1 font-mono text-base font-semibold leading-none tabular-nums"
        style={{ color: accentColor ?? 'rgb(var(--c-ink))' }}
      >
        {value}
      </p>
    </div>
  );
}
