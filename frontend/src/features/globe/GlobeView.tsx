import { useCallback, useEffect, useMemo, useRef } from 'react';
import Map, { Layer, Source, type MapRef, type MapLayerMouseEvent, type ViewStateChangeEvent } from 'react-map-gl';
import type { Map as MapboxMap } from 'mapbox-gl';
import {
  HAS_TOKEN,
  MAPBOX_TOKEN,
  applyAtmosphere,
  forceEnglishLabels,
  styleForTheme,
} from './mapConfig';
import { onThemeChange } from '@/lib/chartTokens';
import { cssHex } from '@/viz/palette';
import { buildGlobeGeoJSON } from './geojson';
import { useGlobeAnimation } from './useGlobeAnimation';
import { useOperationalCamera } from './useOperationalCamera';
import { VesselHudCard } from './VesselHudCard';
import { FacilityCard } from './FacilityCard';
import { CorridorCard } from './CorridorCard';
import { MapTokenMissing } from './MapTokenMissing';
import { useNetworkModel } from '@/viz/model';
import { useSelectionStore, type GlobeEntity } from '@/store/selectionStore';
import { useThemeStore } from '@/store/themeStore';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { TierBadge } from '@/components/ui/TierBadge';
import { Wordmark } from '@/components/brand/Wordmark';

/* ------------------------------------------------------------------ */
/* Interactive layer IDs — only operational layers, never decorative   */
/* ------------------------------------------------------------------ */

const INTERACTIVE_LAYERS = ['vessels', 'facility-dots', 'corridor-fill'];

/**
 * Selection precedence: Vessel > Facility > Corridor.
 * When features from multiple layers overlap at a click, the highest-priority
 * layer wins. Lower number = higher priority.
 */
const LAYER_PRIORITY: Record<string, number> = {
  'vessels': 0,
  'facility-dots': 1,
  'corridor-fill': 2,
};

/* ------------------------------------------------------------------ */
/* Feature-state helpers (module-level, no allocation per call)        */
/* ------------------------------------------------------------------ */

type FeatureRef = { source: string; id: string };

function resolveFeatureRef(layerId: string, props: Record<string, unknown>): FeatureRef | null {
  if (layerId === 'vessels' && props.id) return { source: 'vessels', id: String(props.id) };
  if (layerId === 'facility-dots' && props.id) return { source: 'facilities', id: String(props.id) };
  if (layerId === 'corridor-fill' && props.corridorId) return { source: 'corridors', id: String(props.corridorId) };
  return null;
}

function layerToEntityType(layerId: string): GlobeEntity['type'] | null {
  if (layerId === 'vessels') return 'vessel';
  if (layerId === 'facility-dots') return 'facility';
  if (layerId === 'corridor-fill') return 'corridor';
  return null;
}

function setFState(map: MapboxMap, ref: FeatureRef, state: Record<string, unknown>) {
  try { map.setFeatureState({ source: ref.source, id: ref.id }, state); } catch { /* not ready */ }
}

function removeFState(map: MapboxMap, ref: FeatureRef) {
  try { map.removeFeatureState({ source: ref.source, id: ref.id }); } catch { /* ignore */ }
}

function pickBestFeature(features: MapLayerMouseEvent['features']) {
  if (!features || features.length === 0) return undefined;
  if (features.length === 1) return features[0];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const sorted = [...features].sort((a, b) => {
    const pa = LAYER_PRIORITY[(a as any).layer?.id ?? ''] ?? 99;
    const pb = LAYER_PRIORITY[(b as any).layer?.id ?? ''] ?? 99;
    return pa - pb;
  });
  return sorted[0];
}

/* ================================================================== */
/* GlobeView                                                           */
/* ================================================================== */

export function GlobeView() {
  const mapRef = useRef<MapRef>(null);
  const mapObj = useRef<MapboxMap | null>(null);
  const lastInteract = useRef(0);
  const reduced = useReducedMotion();
  const theme = useThemeStore((s) => s.theme);

  const model = useNetworkModel();

  /* Unified Globe entity selection (Stage C) */
  const globeEntity = useSelectionStore((s) => s.globeEntity);
  const setGlobeEntity = useSelectionStore((s) => s.setGlobeEntity);

  /* Legacy vessel selection for VesselHudCard backward-compatibility */
  const selectedVesselId = useSelectionStore((s) => s.vesselId);
  const setVessel = useSelectionStore((s) => s.setVessel);

  // GeoJSON assembly — theme is a dep so baked hex colors track palette.
  const geo = useMemo(() => buildGlobeGeoJSON(model), [model, theme]);

  /* ---- Operational camera (Stage D) ---- */
  useOperationalCamera(mapRef, globeEntity, { model, reduced });

  /* ---- Animation loop — pauses auto-rotation when entity focused ---- */
  useGlobeAnimation(mapRef, {
    rawMap: mapObj,
    reduced,
    interacting: () => Date.now() - lastInteract.current < 3500,
    hasReroute: () => geo.reroute.features.length > 0,
    entityFocused: !!globeEntity,
  });

  /* ---- Theme-driven layer colors ---- */
  const applyLayerColors = useCallback((map: MapboxMap) => {
    const accent = cssHex('--c-beacon');
    const catPipeline = cssHex('--c-cat-1');
    const rail = cssHex('--c-tier-optimal');
    const vesselStroke = cssHex('--c-ink');
    const set = (id: string, prop: string, val: string) => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        if (map.getLayer(id)) map.setPaintProperty(id, prop as any, val);
      } catch { /* layer not ready */ }
    };
    set('routes-sea', 'line-color', accent);
    set('routes-pipeline', 'line-color', catPipeline);
    set('routes-rail', 'line-color', rail);
    set('reroute-line', 'line-color', accent);
    set('vessels', 'circle-stroke-color', vesselStroke);
  }, []);

  const onLoad = useCallback(
    (e: { target: MapboxMap }) => {
      const map = e.target;
      mapObj.current = map;
      const setup = () => {
        forceEnglishLabels(map);
        applyAtmosphere(map, useThemeStore.getState().theme);
        applyLayerColors(map);
      };
      setup();
      map.on('style.load', setup);
      map.on('idle', () => applyLayerColors(map));
    },
    [applyLayerColors],
  );

  useEffect(
    () => onThemeChange(() => { if (mapObj.current) applyLayerColors(mapObj.current); }),
    [applyLayerColors],
  );

  const onMove = useCallback((e: ViewStateChangeEvent) => {
    if (e.originalEvent) lastInteract.current = Date.now();
  }, []);

  const onMoveStart = useCallback((e: ViewStateChangeEvent) => {
    if (e.originalEvent) lastInteract.current = Date.now();
  }, []);

  /* ================================================================ */
  /* Context Focus — feature-state { focused: true } on selection     */
  /* ================================================================ */

  const focusedRefs = useRef<FeatureRef[]>([]);

  useEffect(() => {
    const map = mapObj.current;
    if (!map) return;

    // Clear previous focus
    for (const ref of focusedRefs.current) removeFState(map, ref);
    focusedRefs.current = [];

    if (!globeEntity) return;

    const newFocused: FeatureRef[] = [];

    switch (globeEntity.type) {
      case 'vessel': {
        // Focus the vessel itself
        newFocused.push({ source: 'vessels', id: globeEntity.id });
        // Focus its corridor
        const mv = model.vessels.find((v) => v.vessel.id === globeEntity.id);
        if (mv) {
          newFocused.push({ source: 'corridors', id: mv.vessel.corridorId });
        }
        break;
      }
      case 'facility': {
        // Focus the facility itself
        newFocused.push({ source: 'facilities', id: globeEntity.id });
        // Focus its corridor
        const mf = model.facilities.find((f) => f.facility.id === globeEntity.id);
        if (mf?.facility.corridorId) {
          newFocused.push({ source: 'corridors', id: mf.facility.corridorId });
        }
        break;
      }
      case 'corridor': {
        // Focus the corridor itself
        newFocused.push({ source: 'corridors', id: globeEntity.id });
        // Focus connected facilities
        for (const mf of model.facilities) {
          if (mf.facility.corridorId === globeEntity.id) {
            newFocused.push({ source: 'facilities', id: mf.facility.id });
          }
        }
        // Focus vessels in this corridor
        for (const mv of model.vessels) {
          if (mv.vessel.corridorId === globeEntity.id) {
            newFocused.push({ source: 'vessels', id: mv.vessel.id });
          }
        }
        break;
      }
    }

    for (const ref of newFocused) setFState(map, ref, { focused: true });
    focusedRefs.current = newFocused;
  }, [globeEntity, model]);

  /* ================================================================ */
  /* Hover — feature-state { hover: true }, cursor swap               */
  /* ================================================================ */

  const hoveredRef = useRef<FeatureRef | null>(null);

  const onMouseMove = useCallback((e: MapLayerMouseEvent) => {
    const map = mapObj.current;
    if (!map) return;

    const feat = pickBestFeature(e.features ?? []);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const layerId = (feat as any)?.layer?.id as string | undefined;
    const props = feat?.properties as Record<string, unknown> | undefined;

    let newHover: FeatureRef | null = null;
    if (layerId && props) newHover = resolveFeatureRef(layerId, props);

    const prev = hoveredRef.current;
    if (prev && newHover && prev.source === newHover.source && prev.id === newHover.id) return;

    if (prev) removeFState(map, prev);
    if (newHover) {
      setFState(map, newHover, { hover: true });
      map.getCanvas().style.cursor = 'pointer';
    } else {
      map.getCanvas().style.cursor = 'grab';
    }
    hoveredRef.current = newHover;
  }, []);

  const onMouseLeave = useCallback(() => {
    const map = mapObj.current;
    if (!map) return;
    if (hoveredRef.current) {
      removeFState(map, hoveredRef.current);
      hoveredRef.current = null;
    }
    map.getCanvas().style.cursor = 'grab';
  }, []);

  /* ================================================================ */
  /* Click — unified entity selection with precedence                  */
  /* ================================================================ */

  const onClick = useCallback(
    (e: MapLayerMouseEvent) => {
      const feat = pickBestFeature(e.features ?? []);
      if (!feat) {
        setGlobeEntity(null);
        setVessel(null);
        return;
      }
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const layerId = (feat as any).layer?.id as string | undefined;
      const props = feat.properties as Record<string, unknown> | undefined;
      if (!layerId || !props) return;

      const entityType = layerToEntityType(layerId);
      const ref = resolveFeatureRef(layerId, props);
      if (!entityType || !ref) return;

      setGlobeEntity({ type: entityType, id: ref.id });
      setVessel(entityType === 'vessel' ? ref.id : null);
    },
    [setGlobeEntity, setVessel],
  );

  /* ================================================================ */
  /* Escape key                                                        */
  /* ================================================================ */

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setGlobeEntity(null);
        setVessel(null);
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [setGlobeEntity, setVessel]);

  if (!HAS_TOKEN) return <MapTokenMissing />;

  /* ---- Resolved theme hex values ---- */
  const hullHex = cssHex('--c-hull');
  const hasFocus = !!globeEntity;

  return (
    <div className="relative h-full w-full overflow-hidden bg-abyss">
      <Map
        ref={mapRef}
        mapboxAccessToken={MAPBOX_TOKEN}
        initialViewState={{ longitude: 58, latitude: 21, zoom: 2.3 }}
        projection={{ name: 'globe' }}
        mapStyle={styleForTheme(theme)}
        interactiveLayerIds={INTERACTIVE_LAYERS}
        onLoad={onLoad}
        onMove={onMove}
        onMoveStart={onMoveStart}
        onClick={onClick}
        onMouseMove={onMouseMove}
        onMouseLeave={onMouseLeave}
        attributionControl={false}
        style={{ position: 'absolute', inset: 0 }}
        cursor="grab"
      >
        {/* ============================================================ */}
        {/* Facility context — lowest visual layer                        */}
        {/* ============================================================ */}
        <Source id="facilities" type="geojson" data={geo.facilities} promoteId="id">
          <Layer
            id="facility-dots"
            type="circle"
            paint={{
              'circle-color': ['get', 'color'],
              'circle-radius': [
                'interpolate', ['linear'], ['zoom'],
                1.5, ['match', ['get', 'type'], 'refinery', 2.5, 'port', 2, 1.5],
                4.5, [
                  'case',
                  ['boolean', ['feature-state', 'hover'], false],
                  ['match', ['get', 'type'], 'refinery', 7, 'port', 6, 5.5],
                  ['boolean', ['feature-state', 'focused'], false],
                  ['match', ['get', 'type'], 'refinery', 6.5, 'port', 5.5, 5],
                  ['match', ['get', 'type'], 'refinery', 5.5, 'port', 4.5, 4],
                ],
              ],
              'circle-opacity': [
                'interpolate', ['linear'], ['zoom'],
                1.5, 0.5,
                4.5, [
                  'case',
                  ['boolean', ['feature-state', 'hover'], false], 0.95,
                  ['boolean', ['feature-state', 'focused'], false], 0.9,
                  hasFocus ? 0.3 : 0.75,
                ],
              ],
              'circle-stroke-width': [
                'case',
                ['boolean', ['feature-state', 'focused'], false], 2,
                ['boolean', ['feature-state', 'hover'], false], 1.6,
                0.8,
              ],
              'circle-stroke-color': hullHex,
              'circle-stroke-opacity': [
                'case',
                ['boolean', ['feature-state', 'hover'], false], 0.9,
                ['boolean', ['feature-state', 'focused'], false], 0.85,
                0.5,
              ],
            }}
          />
          <Layer
            id="facility-labels"
            type="symbol"
            minzoom={4.5}
            layout={{
              'text-field': ['get', 'short'],
              'text-size': 9,
              'text-font': ['DIN Pro Medium', 'Arial Unicode MS Regular'],
              'text-offset': [0, 1.3],
              'text-anchor': 'top',
              'text-letter-spacing': 0.08,
              'text-transform': 'uppercase',
              'text-allow-overlap': false,
            }}
            paint={{
              'text-color': cssHex('--c-haze'),
              'text-halo-color': cssHex('--c-abyss'),
              'text-halo-width': 1,
              'text-opacity': 0.7,
            }}
          />
        </Source>

        {/* ============================================================ */}
        {/* Corridors                                                     */}
        {/* ============================================================ */}
        <Source id="corridors" type="geojson" data={geo.corridors} promoteId="corridorId">
          <Layer
            id="corridor-fill"
            type="fill"
            paint={{
              'fill-color': ['get', 'color'],
              'fill-opacity': [
                'case',
                ['boolean', ['feature-state', 'focused'], false], 0.32,
                ['boolean', ['feature-state', 'hover'], false], 0.28,
                hasFocus ? 0.06 : 0.14,
              ],
            }}
          />
          <Layer
            id="corridor-line"
            type="line"
            paint={{
              'line-color': ['get', 'color'],
              'line-width': [
                'case',
                ['boolean', ['feature-state', 'focused'], false], 2.5,
                1.5,
              ],
              'line-opacity': [
                'case',
                ['boolean', ['feature-state', 'focused'], false], 0.9,
                hasFocus ? 0.35 : 0.7,
              ],
            }}
          />
        </Source>

        {/* Full network */}
        <Source id="network" type="geojson" data={geo.network}>
          <Layer
            id="routes-sea"
            type="line"
            filter={['==', ['get', 'kind'], 'sea']}
            layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            paint={{ 'line-color': cssHex('--c-beacon'), 'line-width': 1.8, 'line-opacity': 0.85 }}
          />
          <Layer
            id="routes-pipeline"
            type="line"
            filter={['==', ['get', 'kind'], 'pipeline']}
            layout={{ 'line-cap': 'butt', 'line-join': 'round' }}
            paint={{ 'line-color': cssHex('--c-cat-1'), 'line-width': 2.2, 'line-dasharray': [2, 2] }}
          />
          <Layer
            id="routes-rail"
            type="line"
            filter={['==', ['get', 'kind'], 'rail']}
            layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            paint={{ 'line-color': cssHex('--c-tier-optimal'), 'line-width': 2, 'line-dasharray': [0.5, 2.5] }}
          />
        </Source>

        {/* Active reroute — marching dash */}
        <Source id="reroute" type="geojson" data={geo.reroute}>
          <Layer
            id="reroute-line"
            type="line"
            layout={{ 'line-cap': 'round', 'line-join': 'round' }}
            paint={{ 'line-color': cssHex('--c-beacon'), 'line-width': 3, 'line-dasharray': [0, 4, 3] }}
          />
        </Source>

        {/* ============================================================ */}
        {/* Vessels — topmost interactive layer                           */}
        {/* ============================================================ */}
        <Source id="vessels" type="geojson" data={geo.vessels} promoteId="id">
          <Layer
            id="vessels-glow"
            type="circle"
            filter={['==', ['get', 'deviating'], 1]}
            paint={{ 'circle-color': ['get', 'color'], 'circle-radius': 14, 'circle-opacity': 0.3, 'circle-blur': 0.6 }}
          />
          <Layer
            id="vessels"
            type="circle"
            paint={{
              'circle-color': ['get', 'color'],
              'circle-radius': [
                'case',
                ['boolean', ['feature-state', 'hover'], false],
                ['case', ['==', ['get', 'deviating'], 1], 8, 6],
                ['boolean', ['feature-state', 'focused'], false],
                ['case', ['==', ['get', 'deviating'], 1], 7, 5.5],
                ['case', ['==', ['get', 'deviating'], 1], 6, 4],
              ],
              'circle-opacity': [
                'case',
                ['boolean', ['feature-state', 'focused'], false], 1,
                ['boolean', ['feature-state', 'hover'], false], 1,
                hasFocus ? 0.4 : 1,
              ],
              'circle-stroke-width': [
                'case',
                ['boolean', ['feature-state', 'focused'], false], 2.2,
                ['boolean', ['feature-state', 'hover'], false], 2,
                1.4,
              ],
              'circle-stroke-color': cssHex('--c-ink'),
            }}
          />
        </Source>
      </Map>

      {/* HUD reticle frame */}
      <ReticleFrame />

      {/* Title panel */}
      <div className="pointer-events-none absolute left-4 top-4 max-w-xs">
        <div className="jali pointer-events-auto rounded-sm border border-rule bg-hull/80 p-3 shadow-lg shadow-abyss/20 backdrop-blur">
          <div className="mb-2 flex items-center gap-2">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-beacon" aria-hidden />
            <span className="eyebrow text-beacon">Global Theatre · Live</span>
          </div>
          <Wordmark size="sm" />
          <p className="mt-2 text-2xs leading-relaxed text-haze">
            {model.vessels.length} India-bound tankers tracked. Click any contact for
            crude-compatibility intel.
          </p>
          <div className="mt-2.5 flex flex-wrap gap-x-3 gap-y-1 border-t border-rule/60 pt-2">
            <LegendLine color={cssHex('--c-beacon')} label="Sea lane" />
            <LegendLine color={cssHex('--c-cat-1')} label="Pipeline" dashed />
            <LegendLine color={cssHex('--c-tier-optimal')} label="Rail" dotted />
          </div>
          <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1">
            <LegendDot color={cssHex('--c-haze')} label="Refinery" size={5} />
            <LegendDot color={cssHex('--c-haze')} label="Port" size={4} />
            <LegendDot color={cssHex('--c-haze')} label="LNG" size={3} />
          </div>
        </div>
      </div>

      {/* Corridor legend */}
      <div className="jali pointer-events-auto absolute bottom-6 left-4 rounded-sm border border-rule bg-hull/80 p-3 shadow-lg shadow-abyss/20 backdrop-blur">
        <p className="eyebrow mb-2">Corridor Risk</p>
        <div className="space-y-1.5">
          {model.risks.map((r) => (
            <div key={r.corridorId} className="flex items-center justify-between gap-4">
              <span className="text-2xs text-ink">{r.name}</span>
              <div className="flex items-center gap-2">
                <span className="font-mono text-2xs tabular-nums text-ink">{r.hazardScore}</span>
                <TierBadge tier={r.riskTier} short />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Entity info cards — only one visible at a time */}
      <VesselHudCard vesselId={selectedVesselId} onClose={() => { setVessel(null); setGlobeEntity(null); }} />
      <FacilityCard entity={globeEntity} onClose={() => setGlobeEntity(null)} />
      <CorridorCard entity={globeEntity} onClose={() => setGlobeEntity(null)} />
    </div>
  );
}

/* ================================================================== */
/* Small HUD helper components                                        */
/* ================================================================== */

function LegendLine({ color, label, dashed, dotted }: { color: string; label: string; dashed?: boolean; dotted?: boolean }) {
  return (
    <span className="flex items-center gap-1.5">
      <svg width="18" height="6" viewBox="0 0 18 6" aria-hidden>
        <line
          x1="0"
          y1="3"
          x2="18"
          y2="3"
          stroke={color}
          strokeWidth="2"
          strokeDasharray={dashed ? '4 3' : dotted ? '1 3' : undefined}
          strokeLinecap="round"
        />
      </svg>
      <span className="font-mono text-[10px] uppercase tracking-wider text-haze">{label}</span>
    </span>
  );
}

function LegendDot({ color, label, size }: { color: string; label: string; size: number }) {
  return (
    <span className="flex items-center gap-1.5">
      <span
        className="inline-block rounded-full"
        style={{ width: size, height: size, backgroundColor: color }}
        aria-hidden
      />
      <span className="font-mono text-[10px] uppercase tracking-wider text-haze">{label}</span>
    </span>
  );
}

/** HUD corner brackets + hairline frame over the globe. */
function ReticleFrame() {
  const corner = 'pointer-events-none absolute h-6 w-6 border-beacon/50';
  return (
    <div className="pointer-events-none absolute inset-3 z-10">
      <span className={`${corner} left-0 top-0 border-l border-t`} />
      <span className={`${corner} right-0 top-0 border-r border-t`} />
      <span className={`${corner} bottom-0 left-0 border-b border-l`} />
      <span className={`${corner} bottom-0 right-0 border-b border-r`} />
    </div>
  );
}
