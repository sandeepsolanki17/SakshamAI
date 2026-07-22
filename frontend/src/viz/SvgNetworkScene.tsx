import { useEffect, useMemo, useRef, useState } from 'react';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { onThemeChange } from '@/lib/chartTokens';
import { useVizClock, CADENCE } from './motion';
import { makeProjection, coastPath, smoothGeoPath, pointAlong, COASTS, SCENE_W, SCENE_H } from './geo';
import { useNetworkModel, type ModelFacility } from './model';
import { IntelTag } from './IntelTag';
import { tierColor, surface, lines, glow, glyphs, states } from './palette';
import type { Facility } from '@/mocks/data/facilities';

/**
 * viz/SvgNetworkScene — the shared national-scene renderer. One
 * implementation, mounted by the Landing preview (ambient) and the Operator
 * Board (interactive); both consume the same NetworkModel, palette, and
 * clock, so the surfaces cannot diverge.
 *
 * Geographic realism (vs the old schematic):
 *  - real Natural Earth coastline geometry (India ~414 pts + Sri Lanka +
 *    neighbouring Gulf/Arabian/Bengal coasts for context),
 *  - layered base: bathymetry-style ocean gradients, coastal shelf glow
 *    (triple re-stroke), land texture (static feTurbulence) + NW light,
 *  - Catmull-Rom smoothed lanes/pipelines/rail — no hand-ruled lines,
 *  - cartographic finishing: labelled graticule, scale bar, port labels.
 *
 * Scene descriptor: pages declare what to show; the engine renders it.
 */
export interface SceneDescriptor {
  mode: 'ambient' | 'interactive';
  layers?: Array<'coast' | 'graticule' | 'infra' | 'lanes' | 'facilities' | 'vessels' | 'labels'>;
  /** Dim everything except this corridor + its facilities (incident focus). */
  focusCorridorId?: string | null;
  /** Board selection ring. */
  activeFacilityId?: string | null;
  onFacilityClick?: (f: Facility, origin: { x: number; y: number }) => void;
  className?: string;
}

const ALL_LAYERS: NonNullable<SceneDescriptor['layers']> = [
  'coast', 'graticule', 'infra', 'lanes', 'facilities', 'vessels', 'labels',
];

const GRAT_LONS = [65, 70, 75, 80, 85, 90, 95];
const GRAT_LATS = [5, 10, 15, 20, 25, 30, 35];

/** Ports that get identifying labels (cartographic finishing, not clutter). */
const LABELLED: Record<string, [number, number]> = {
  jamnagar: [4, -6],
  'mumbai-bpcl': [5, 2],
  kochi: [5, 4],
  'paradip-port': [4, -5],
  'chennai-port': [5, 4],
  visakh: [5, -5],
};

export function SvgNetworkScene({
  mode,
  layers = ALL_LAYERS,
  focusCorridorId = null,
  activeFacilityId = null,
  onFacilityClick,
  className,
}: SceneDescriptor) {
  const model = useNetworkModel();
  const reduced = useReducedMotion();
  const proj = useMemo(() => makeProjection(), []);
  const [hover, setHover] = useState<ModelFacility | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  // Palette colors are read from live CSS tokens at render — re-render on
  // theme switch so both themes stay correct.
  const [, themeTick] = useState(0);
  useEffect(() => onThemeChange(() => themeTick((t) => t + 1)), []);

  const has = (l: NonNullable<SceneDescriptor['layers']>[number]) => layers.includes(l);
  const interactive = mode === 'interactive';

  /* ---- static path caches ---- */
  const paths = useMemo(() => {
    const india = coastPath(COASTS.india, proj);
    const sriLanka = coastPath(COASTS.sriLanka, proj);
    const neighbors = COASTS.neighbors.map((n) => coastPath(n.ring, proj));
    const andaman = (COASTS.andamanNicobar ?? []).map((ring) => coastPath(ring, proj));
    const lakshadweep = (COASTS.lakshadweep ?? []).map((ring) => coastPath(ring, proj));
    const lanePaths = model.lanes.map((l) => ({ lane: l, d: smoothGeoPath(l.waypoints, proj) }));
    const infraPaths = model.infra.map((i) => ({ infra: i, d: smoothGeoPath(i.waypoints, proj) }));
    return { india, sriLanka, neighbors, andaman, lakshadweep, lanePaths, infraPaths };
  }, [proj, model.lanes, model.infra]);

  const nodeXY = useMemo(
    () => Object.fromEntries(model.facilities.map((m) => [m.facility.id, proj.toXY(m.facility.lon, m.facility.lat)])),
    [model.facilities, proj],
  );

  /* ---- clock-driven animation: dash drift + vessel drift (refs, no re-render) ---- */
  const laneGroupRef = useRef<SVGGElement>(null);
  const vesselGroupRef = useRef<SVGGElement>(null);
  const vesselsOnLanes = useMemo(
    () =>
      model.vessels
        .filter((v) => v.laneId)
        .map((v) => ({ ...v, lane: model.lanes.find((l) => l.id === v.laneId)! }))
        .filter((v) => v.lane)
        // ambient shows a calmer sea; interactive shows the full picture
        .slice(0, mode === 'ambient' ? 10 : 26),
    [model.vessels, model.lanes, mode],
  );

  useVizClock((t) => {
    // Lane dash drift — one cadence for every surface.
    laneGroupRef.current
      ?.querySelectorAll<SVGPathElement>('[data-lane-dash]')
      .forEach((el) => el.setAttribute('stroke-dashoffset', String(-((t / CADENCE.laneDash) * 96) % 96)));
    // Vessels advance along their lanes.
    vesselGroupRef.current
      ?.querySelectorAll<SVGGElement>('[data-vessel-t]')
      .forEach((el) => {
        const t0 = Number(el.dataset.vesselT);
        const laneIdx = Number(el.dataset.laneIdx);
        const lane = model.lanes[laneIdx];
        if (!lane) return;
        const prog = (t0 + t / CADENCE.vesselDrift) % 1;
        const p = pointAlong(lane.waypoints, proj, prog);
        el.setAttribute('transform', `translate(${p.x.toFixed(2)},${p.y.toFixed(2)}) rotate(${p.angle.toFixed(1)})`);
      });
  }, has('vessels') || has('lanes'));

  /* ---- incident focus dimming ---- */
  const dimmed = (corridorId?: string | null) =>
    focusCorridorId != null && corridorId !== focusCorridorId;

  function facilityDimmed(m: ModelFacility): boolean {
    if (focusCorridorId == null) return false;
    return m.facility.corridorId !== focusCorridorId;
  }

  function activate(m: ModelFacility, e: React.MouseEvent | React.KeyboardEvent) {
    if (!onFacilityClick) return;
    const rect = svgRef.current!.getBoundingClientRect();
    const origin =
      'clientX' in e && e.clientX
        ? { x: e.clientX, y: e.clientY }
        : {
            x: rect.left + (nodeXY[m.facility.id].x / proj.w) * rect.width,
            y: rect.top + (nodeXY[m.facility.id].y / proj.h) * rect.height,
          };
    onFacilityClick(m.facility, origin);
  }

  return (
    <div className={`relative h-full w-full overflow-hidden ${className ?? ''}`}>
      <svg
        ref={svgRef}
        viewBox={`0 0 ${proj.w} ${proj.h}`}
        preserveAspectRatio="xMidYMid meet"
        className="h-full w-full"
        role={interactive ? 'group' : 'img'}
        aria-label="India national energy network — live operational picture"
      >
        <defs>
          {/* Bathymetry-style ocean depth */}
          <radialGradient id="vz-ocean-w" cx="18%" cy="52%" r="75%">
            <stop offset="0%" stopColor={surface.oceanShallow()} stopOpacity="0.35" />
            <stop offset="55%" stopColor={surface.ocean()} stopOpacity="0" />
          </radialGradient>
          <radialGradient id="vz-ocean-se" cx="82%" cy="82%" r="70%">
            <stop offset="0%" stopColor={surface.oceanShallow()} stopOpacity="0.28" />
            <stop offset="60%" stopColor={surface.ocean()} stopOpacity="0" />
          </radialGradient>
          {/* NW light across the landmass */}
          <linearGradient id="vz-land-light" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="rgb(255 255 255 / 0.05)" />
            <stop offset="55%" stopColor="rgb(255 255 255 / 0)" />
            <stop offset="100%" stopColor="rgb(0 0 0 / 0.14)" />
          </linearGradient>
          {/* Static land grain — rasterised once, no per-frame cost */}
          <filter id="vz-grain" x="0%" y="0%" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n" />
            <feColorMatrix in="n" type="matrix" values="0 0 0 0 0.85 0 0 0 0 0.78 0 0 0 0 0.62 0 0 0 0.05 0" />
            <feComposite operator="in" in2="SourceGraphic" />
          </filter>
          {/* Corridor glow (capped — glow is signal) */}
          <filter id="vz-lane-glow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation={glow.corridorBlur} />
          </filter>
        </defs>

        {/* ---------- BASE: ocean ---------- */}
        <rect width={proj.w} height={proj.h} fill={surface.ocean()} />
        <rect width={proj.w} height={proj.h} fill="url(#vz-ocean-w)" />
        <rect width={proj.w} height={proj.h} fill="url(#vz-ocean-se)" />

        {/* ---------- graticule ---------- */}
        {has('graticule') && (
          <g stroke={surface.graticule()} strokeWidth="0.35">
            {GRAT_LATS.map((lat) => {
              const { y } = proj.toXY(75, lat);
              return <line key={`la-${lat}`} x1="0" y1={y} x2={proj.w} y2={y} />;
            })}
            {GRAT_LONS.map((lon) => {
              const { x } = proj.toXY(lon, 20);
              return <line key={`lo-${lon}`} x1={x} y1="0" x2={x} y2={proj.h} />;
            })}
          </g>
        )}

        {/* ---------- coasts ---------- */}
        {has('coast') && (
          <g>
            {/* neighbouring coasts — context, not subject */}
            {paths.neighbors.map((d, i) => (
              <path key={i} d={d} fill={surface.neighborLand()} stroke={surface.neighborEdge()} strokeWidth="0.5" strokeLinejoin="round" />
            ))}
            {/* coastal shelf glow: triple re-stroke under the landmass */}
            <path d={paths.india} fill="none" stroke={surface.landEdge()} strokeOpacity="0.08" strokeWidth="7" strokeLinejoin="round" />
            <path d={paths.india} fill="none" stroke={surface.landEdge()} strokeOpacity="0.14" strokeWidth="3.6" strokeLinejoin="round" />
            {/* landmass */}
            <path d={paths.india} fill={surface.land()} stroke={surface.landEdge()} strokeWidth="0.9" strokeLinejoin="round" />
            <path d={paths.india} fill="url(#vz-land-light)" />
            <path d={paths.india} filter="url(#vz-grain)" fill={surface.land()} />
            {/* Andaman & Nicobar Islands */}
            {paths.andaman.map((d, i) => (
              <g key={`andaman-${i}`}>
                <path d={d} fill={surface.land()} stroke={surface.landEdge()} strokeWidth="0.7" strokeLinejoin="round" />
                <path d={d} fill="url(#vz-land-light)" />
              </g>
            ))}
            {/* Lakshadweep Islands */}
            {paths.lakshadweep.map((d, i) => (
              <g key={`laksh-${i}`}>
                <path d={d} fill={surface.land()} stroke={surface.landEdge()} strokeWidth="0.7" strokeLinejoin="round" />
                <path d={d} fill="url(#vz-land-light)" />
              </g>
            ))}
            {/* Sri Lanka */}
            <path d={paths.sriLanka} fill={surface.neighborLand()} stroke={surface.neighborEdge()} strokeWidth="0.5" />
          </g>
        )}

        {/* ---------- onshore infrastructure ---------- */}
        {has('infra') && (
          <g fill="none" strokeLinecap="round">
            {paths.infraPaths.map(({ infra, d }) => {
              const st = infra.kind === 'pipeline' ? lines.pipeline : lines.rail;
              return (
                <path
                  key={infra.id}
                  d={d}
                  stroke={st.color()}
                  strokeWidth={st.width}
                  strokeDasharray={st.dash}
                  opacity={focusCorridorId ? states.dimOpacity : 0.85}
                />
              );
            })}
          </g>
        )}

        {/* ---------- shipping lanes ---------- */}
        {has('lanes') && (
          <g ref={laneGroupRef} fill="none" strokeLinecap="round">
            {paths.lanePaths.map(({ lane, d }) => {
              const c = tierColor(lane.tier);
              const dim = dimmed(lane.corridorId);
              const hot = lane.tier === 'disruption' || lane.tier === 'crisis';
              return (
                <g key={lane.id} opacity={dim ? states.dimOpacity : 1}>
                  {/* risk glow under elevated corridors */}
                  {hot && !dim && (
                    <path d={d} stroke={c} strokeWidth="3.2" strokeOpacity={glow.corridorOpacity} filter="url(#vz-lane-glow)" />
                  )}
                  {/* casing separates the lane from the ocean field */}
                  <path d={d} stroke={lines.laneCasing.color()} strokeWidth={lines.laneCasing.width} />
                  <path
                    d={d}
                    data-lane-dash
                    stroke={c}
                    strokeOpacity={0.75}
                    strokeWidth={lines.lane.width}
                    strokeDasharray={lines.lane.dash}
                  />
                </g>
              );
            })}
          </g>
        )}

        {/* ---------- vessels underway ---------- */}
        {has('vessels') && (
          <g ref={vesselGroupRef}>
            {vesselsOnLanes.map((v) => {
              const laneIdx = model.lanes.findIndex((l) => l.id === v.laneId);
              const start = pointAlong(v.lane.waypoints, proj, v.laneT);
              const c = tierColor(v.tier);
              const r = v.vessel.deviation ? glyphs.vesselDeviating : glyphs.vessel;
              const dim = dimmed(v.lane.corridorId);
              return (
                <g
                  key={v.vessel.id}
                  data-vessel-t={v.laneT}
                  data-lane-idx={laneIdx}
                  transform={`translate(${start.x.toFixed(2)},${start.y.toFixed(2)}) rotate(${start.angle.toFixed(1)})`}
                  opacity={dim ? states.dimOpacity : 1}
                >
                  {/* wake trail */}
                  <line x1={-r * 2.6} y1="0" x2={-r * 1.1} y2="0" stroke={c} strokeOpacity="0.35" strokeWidth="0.8" />
                  {/* hull — oriented along course */}
                  <polygon points={`${r * 1.4},0 ${-r},${r * 0.75} ${-r},${-r * 0.75}`} fill={c} stroke={surface.ocean()} strokeWidth="0.4" />
                  {v.vessel.deviation && !reduced && (
                    <circle r={r + 1.5} fill="none" stroke={c} strokeWidth="0.5">
                      <animate attributeName="r" values={`${r + 1};${r + 4.5}`} dur={`${CADENCE.pulse}s`} repeatCount="indefinite" />
                      <animate attributeName="opacity" values="0.6;0" dur={`${CADENCE.pulse}s`} repeatCount="indefinite" />
                    </circle>
                  )}
                </g>
              );
            })}
          </g>
        )}

        {/* ---------- facilities ---------- */}
        {has('facilities') && (
          <g>
            {model.facilities.map((m) => {
              const { x, y } = nodeXY[m.facility.id];
              const c = tierColor(m.tier);
              const isActive = activeFacilityId === m.facility.id;
              const dim = facilityDimmed(m);
              const r = glyphs[m.facility.type];
              return (
                <g
                  key={m.facility.id}
                  opacity={dim ? states.dimOpacity : 1}
                  className={interactive ? 'cursor-pointer' : undefined}
                  role={interactive ? 'button' : undefined}
                  tabIndex={interactive ? 0 : undefined}
                  aria-label={
                    interactive
                      ? `${m.facility.name} — ${m.statusLabel}. Open localized heatmap.`
                      : undefined
                  }
                  onMouseEnter={() => setHover(m)}
                  onMouseLeave={() => setHover((h) => (h?.facility.id === m.facility.id ? null : h))}
                  onClick={interactive ? (e) => activate(m, e) : undefined}
                  onKeyDown={
                    interactive
                      ? (e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            activate(m, e);
                          }
                        }
                      : undefined
                  }
                >
                  {/* disrupted: pulse ring */}
                  {m.facility.status === 'disrupted' && !reduced && !dim && (
                    <circle cx={x} cy={y} r={r + 2} fill="none" stroke={c} strokeWidth="0.8">
                      <animate attributeName="r" values={`${r + 1};${r + 6}`} dur="1.8s" repeatCount="indefinite" />
                      <animate attributeName="opacity" values="0.7;0" dur="1.8s" repeatCount="indefinite" />
                    </circle>
                  )}
                  {/* at-risk: slow luminance breath */}
                  {m.facility.status === 'at_risk' && !reduced && !dim && (
                    <circle cx={x} cy={y} r={r + 1.2} fill={c} opacity="0.18">
                      <animate attributeName="opacity" values="0.08;0.3;0.08" dur={`${CADENCE.nodeBreath}s`} repeatCount="indefinite" />
                    </circle>
                  )}
                  {interactive && <circle cx={x} cy={y} r={glyphs.hitTarget} fill="transparent" />}
                  <NodeGlyph type={m.facility.type} x={x} y={y} color={c} active={isActive} />
                  {isActive && (
                    <circle cx={x} cy={y} r={r + 3} fill="none" stroke={states.selectionRing()} strokeWidth="0.9" />
                  )}
                </g>
              );
            })}
          </g>
        )}

        {/* ---------- cartographic labels ---------- */}
        {has('labels') && (
          <g fontFamily="'Space Mono', monospace" style={{ pointerEvents: 'none' }}>
            {/* graticule edge labels */}
            {GRAT_LONS.map((lon) => {
              const { x } = proj.toXY(lon, 20);
              return (
                <text key={`lol-${lon}`} x={x + 1.5} y={proj.h - 3} fontSize="5" fill={surface.labelsFaint()}>
                  {lon}°E
                </text>
              );
            })}
            {GRAT_LATS.filter((l) => l >= 10).map((lat) => {
              const { y } = proj.toXY(75, lat);
              return (
                <text key={`lal-${lat}`} x={2} y={y - 1.5} fontSize="5" fill={surface.labelsFaint()}>
                  {lat}°N
                </text>
              );
            })}
            {/* port/refinery identifiers */}
            {model.facilities
              .filter((m) => LABELLED[m.facility.id])
              .map((m) => {
                const { x, y } = nodeXY[m.facility.id];
                const [dx, dy] = LABELLED[m.facility.id];
                return (
                  <text key={`lab-${m.facility.id}`} x={x + dx} y={y + dy} fontSize="5.5" fill={surface.labels()} letterSpacing="0.4">
                    {m.facility.short.toUpperCase()}
                  </text>
                );
              })}
            {/* scale bar (approx at scene latitude) */}
            <g transform={`translate(${proj.w - 74}, ${proj.h - 12})`}>
              <line x1="0" y1="0" x2="43" y2="0" stroke={surface.labels()} strokeWidth="0.6" />
              <line x1="0" y1="-2" x2="0" y2="2" stroke={surface.labels()} strokeWidth="0.6" />
              <line x1="43" y1="-2" x2="43" y2="2" stroke={surface.labels()} strokeWidth="0.6" />
              <text x="8" y="-2.5" fontSize="5" fill={surface.labelsFaint()}>
                ≈ 500 km
              </text>
            </g>
          </g>
        )}
      </svg>

      {/* hover intel — the shared tag */}
      {hover && (
        <div className="absolute left-2 top-2 z-10">
          <IntelTag
            title={hover.facility.name}
            tierColor={tierColor(hover.tier)}
            lines={[
              `${hover.facility.state} · ${hover.facility.throughput}`,
              `${hover.statusLabel}${hover.facility.corridorId ? ` · feeds via ${hover.facility.corridorId.replace('_', ' ')}` : ''}`,
            ]}
          />
        </div>
      )}
    </div>
  );
}

function NodeGlyph({
  type,
  x,
  y,
  color,
  active,
}: {
  type: Facility['type'];
  x: number;
  y: number;
  color: string;
  active: boolean;
}) {
  const r = glyphs[type];
  const stroke = active ? states.hoverRing() : surface.ocean();
  const sw = active ? 1.1 : 0.7;
  if (type === 'refinery') return <circle cx={x} cy={y} r={r} fill={color} stroke={stroke} strokeWidth={sw} />;
  if (type === 'port')
    return (
      <rect x={x - r} y={y - r} width={r * 2} height={r * 2} fill={color} stroke={stroke} strokeWidth={sw} transform={`rotate(45 ${x} ${y})`} />
    );
  return <polygon points={`${x},${y - r} ${x + r},${y + r} ${x - r},${y + r}`} fill={color} stroke={stroke} strokeWidth={sw} />;
}

export { SCENE_W, SCENE_H };
