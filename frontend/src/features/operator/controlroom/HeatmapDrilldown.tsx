import { useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/Button';
import { cssColor, tierForScore, tierMeta } from '@/lib/riskTiers';
import { chartTokens } from '@/lib/chartTokens';
import { seeded } from '@/lib/format';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { useCorridorRisks } from '@/hooks/queries';
import {
  FACILITY_TYPE_LABEL,
  STATUS_TIER,
  type Facility,
} from '@/mocks/data/facilities';

export interface DrilldownTarget {
  facility: Facility;
  origin: { x: number; y: number };
}

const HEAT_W = 440;
const HEAT_H = 300;

/**
 * Localized risk heatmap drill-down. Emerges (zoom/morph) from the exact node the
 * operator tapped on the network map — not a page navigation — then resolves into
 * a focused density view: overlapping risk zones, 90-day incident density, and the
 * current live issues for that facility. Esc / backdrop / close all dismiss it.
 */
export function HeatmapDrilldown({
  target,
  onClose,
}: {
  target: DrilldownTarget | null;
  onClose: () => void;
}) {
  const reduced = useReducedMotion();
  const navigate = useNavigate();
  const risks = useCorridorRisks();

  const facility = target?.facility ?? null;

  // Dialog focus management: focus moves into the dialog on open and returns
  // to the triggering element on close (Esc/backdrop/✕ all route through
  // onClose, so restoration is symmetric for every dismissal path).
  const closeRef = useRef<HTMLButtonElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (target) {
      restoreRef.current = document.activeElement as HTMLElement | null;
      // Wait a frame so the portal content exists before focusing.
      requestAnimationFrame(() => closeRef.current?.focus());
    } else {
      restoreRef.current?.focus?.();
      restoreRef.current = null;
    }
  }, [target]);

  // Esc closes the drill-down, matching standard modal affordances.
  useEffect(() => {
    if (!target) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [target, onClose]);

  // Live hazard for the facility: inherit its corridor's fused score when it
  // fronts one, else derive a stable score from status + node seed.
  const hazard = useMemo(() => {
    if (!facility) return 70;
    if (facility.corridorId) {
      const cr = risks.data?.find((r) => r.corridorId === facility.corridorId);
      if (cr) return cr.hazardScore;
    }
    const base = facility.status === 'disrupted' ? 34 : facility.status === 'at_risk' ? 58 : 82;
    return Math.round(base + (seeded(facility.id.length * 3.7) - 0.5) * 12);
  }, [facility, risks.data]);

  const model = useMemo(() => (facility ? buildLocalModel(facility) : null), [facility]);

  // Zoom-from-point: translate the panel from the tapped node toward centre.
  const offset = useMemo(() => {
    if (!target || typeof window === 'undefined') return { x: 0, y: 0 };
    return {
      x: target.origin.x - window.innerWidth / 2,
      y: target.origin.y - window.innerHeight / 2,
    };
  }, [target]);

  const tier = tierForScore(hazard);
  const tierColor = facility ? cssColor(`--c-tier-${STATUS_TIER[facility.status]}`) : cssColor('--c-tier-optimal');
  // Legend gradient built from the single theme-correct heat ramp source.
  const heatGradient = `linear-gradient(90deg,${chartTokens().tierRamp.join(',')})`;

  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence>
      {facility && model && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          role="dialog"
          aria-modal="true"
          aria-label={`${facility.name} localized risk heatmap`}
        >
          {/* backdrop */}
          <button
            className="absolute inset-0 bg-abyss/80 backdrop-blur-sm"
            aria-label="Close heatmap"
            onClick={onClose}
          />

          <motion.div
            className="jali relative w-full max-w-3xl overflow-hidden rounded-md border border-signal/40 bg-hull shadow-glow"
            initial={
              reduced
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.28, x: offset.x, y: offset.y }
            }
            animate={{ opacity: 1, scale: 1, x: 0, y: 0 }}
            exit={
              reduced
                ? { opacity: 0 }
                : { opacity: 0, scale: 0.28, x: offset.x, y: offset.y }
            }
            transition={
              reduced
                ? { duration: 0.12 }
                : { type: 'spring', stiffness: 260, damping: 26, mass: 0.9 }
            }
          >
            {/* header */}
            <header className="flex items-start justify-between gap-3 border-b border-hairline px-5 py-3.5">
              <div>
                <p className="eyebrow text-signal">
                  {FACILITY_TYPE_LABEL[facility.type]} · {facility.state} · drill-down
                </p>
                <h2 className="mt-0.5 font-display text-lg font-bold text-ink">{facility.name}</h2>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <div
                    className="font-mono text-2xl leading-none tabular-nums"
                    style={{ color: tierColor }}
                  >
                    {hazard}
                  </div>
                  <div className="font-mono text-[10px] uppercase tracking-wider" style={{ color: tierColor }}>
                    {tierMeta(tier).label}
                  </div>
                </div>
                <button
                  ref={closeRef}
                  onClick={onClose}
                  aria-label="Close"
                  className="flex h-7 w-7 items-center justify-center rounded-sm border border-hairline text-mute transition-colors hover:border-signal hover:text-signal focus-visible:outline focus-visible:outline-2 focus-visible:outline-signal"
                >
                  ✕
                </button>
              </div>
            </header>

            <div className="grid gap-4 p-5 md:grid-cols-[1.4fr_1fr]">
              {/* localized density heatmap */}
              <div className="relative overflow-hidden rounded-sm border border-hairline bg-abyss">
                <svg viewBox={`0 0 ${HEAT_W} ${HEAT_H}`} className="h-full max-h-72 w-full" aria-label="Incident density heatmap">
                  <defs>
                    <filter id="heatBlur" x="-30%" y="-30%" width="160%" height="160%">
                      <feGaussianBlur stdDeviation="14" />
                    </filter>
                    <radialGradient id="focusRing" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor={tierColor} stopOpacity="0.35" />
                      <stop offset="60%" stopColor={tierColor} stopOpacity="0.10" />
                      <stop offset="100%" stopColor={tierColor} stopOpacity="0" />
                    </radialGradient>
                  </defs>

                  {/* soft density field */}
                  <g filter="url(#heatBlur)" opacity="0.85">
                    {model.density.map((d, i) => (
                      <circle key={i} cx={d.x} cy={d.y} r={d.r} fill={heatColor(d.weight)} opacity={0.5 + d.weight * 0.4} />
                    ))}
                  </g>

                  {/* focus ring on the facility */}
                  <circle cx={HEAT_W / 2} cy={HEAT_H / 2} r={120} fill="url(#focusRing)" />
                  <circle cx={HEAT_W / 2} cy={HEAT_H / 2} r={7} fill={tierColor} stroke="rgb(var(--c-ink))" strokeWidth="1.5" />
                  <circle cx={HEAT_W / 2} cy={HEAT_H / 2} r={7} fill="none" stroke={tierColor} strokeOpacity="0.5">
                    {!reduced && <animate attributeName="r" values="7;22" dur="2s" repeatCount="indefinite" />}
                    {!reduced && <animate attributeName="opacity" values="0.6;0" dur="2s" repeatCount="indefinite" />}
                  </circle>

                  {/* historical incident dots */}
                  {model.incidents.map((p, i) => (
                    <circle key={`inc-${i}`} cx={p.x} cy={p.y} r={1.6} fill="rgb(var(--c-ink))" opacity="0.5" />
                  ))}

                  <text x="10" y={HEAT_H - 10} className="fill-mute font-mono" fontSize="9" style={{ letterSpacing: '0.12em' }}>
                    {facility.short.toUpperCase()} · 120KM RADIUS
                  </text>
                </svg>
                <div className="pointer-events-none absolute right-2 top-2 flex items-center gap-1.5 rounded-sm border border-hairline/70 bg-hull/80 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-mute backdrop-blur">
                  <span>low</span>
                  <span className="h-1.5 w-16 rounded-full" style={{ background: heatGradient }} />
                  <span>high</span>
                </div>
              </div>

              {/* stats + live issues */}
              <div className="flex flex-col gap-3">
                <div className="grid grid-cols-2 gap-2">
                  <MiniStat label="Incidents · 90d" value={`${model.incidentCount}`} />
                  <MiniStat label="Density index" value={model.densityIndex.toFixed(1)} />
                  <MiniStat label="Vessels nearby" value={`${model.vesselsNearby}`} />
                  <MiniStat label="Open issues" value={`${model.liveIssues.length}`} />
                </div>

                <div className="min-h-0 flex-1">
                  <p className="eyebrow mb-1.5">Current live issues</p>
                  <ul className="space-y-1.5">
                    {model.liveIssues.map((issue) => (
                      <li key={issue.id} className="rounded-sm border border-hairline bg-abyss/50 px-2.5 py-1.5">
                        <div className="flex items-center gap-1.5">
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ background: cssColor(`--c-tier-${issue.tier}`) }}
                            aria-hidden
                          />
                          <span className="font-display text-2xs font-semibold text-ink">{issue.title}</span>
                        </div>
                        <p className="mt-0.5 font-mono text-[10px] text-mute">{issue.detail}</p>
                      </li>
                    ))}
                  </ul>
                </div>

                <Button
                  variant="primary"
                  size="sm"
                  className="w-full"
                  onClick={() => {
                    onClose();
                    navigate('/heatmap');
                  }}
                >
                  Open full national heatmap →
                </Button>
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-sm border border-hairline bg-abyss/50 px-2.5 py-2">
      <p className="eyebrow">{label}</p>
      <p className="mt-0.5 font-mono text-lg leading-none tabular-nums text-ink">{value}</p>
    </div>
  );
}

function heatColor(weight: number): string {
  const [optimal, friction, disruption, crisis] = chartTokens().tierRamp;
  if (weight > 0.78) return crisis;
  if (weight > 0.55) return disruption;
  if (weight > 0.32) return friction;
  return optimal;
}

interface LocalModel {
  density: Array<{ x: number; y: number; r: number; weight: number }>;
  incidents: Array<{ x: number; y: number }>;
  incidentCount: number;
  densityIndex: number;
  vesselsNearby: number;
  liveIssues: Array<{ id: string; title: string; detail: string; tier: 'friction' | 'disruption' | 'crisis' }>;
}

/** Deterministic localized risk model around a facility — stable per node. */
function buildLocalModel(f: Facility): LocalModel {
  const base = f.id.length * 2.2;
  const intensity = f.status === 'disrupted' ? 1 : f.status === 'at_risk' ? 0.62 : 0.3;

  // Weighted density blobs, clustered toward the centre.
  const blobCount = 10 + Math.round(intensity * 10);
  const density = Array.from({ length: blobCount }, (_, i) => {
    const a = seeded(base + i * 1.7) * Math.PI * 2;
    const dist = seeded(base + i * 2.9) * 150 * (0.4 + intensity * 0.7);
    return {
      x: HEAT_W / 2 + Math.cos(a) * dist,
      y: HEAT_H / 2 + Math.sin(a) * dist * 0.7,
      r: 26 + seeded(base + i * 3.3) * 40,
      weight: Math.min(1, 0.25 + intensity * seeded(base + i * 4.1) + (1 - dist / 200) * 0.3),
    };
  });

  const incidentCount = Math.round(4 + intensity * 26 + seeded(base) * 6);
  const incidents = Array.from({ length: Math.min(60, incidentCount * 2) }, (_, i) => {
    const a = seeded(base + i * 5.1) * Math.PI * 2;
    const dist = seeded(base + i * 6.3) * 160;
    return { x: HEAT_W / 2 + Math.cos(a) * dist, y: HEAT_H / 2 + Math.sin(a) * dist * 0.7 };
  });

  const densityIndex = +(1 + intensity * 8 + seeded(base * 1.3) * 1.5).toFixed(1);
  const vesselsNearby = f.type === 'refinery' || f.type === 'port' ? 2 + Math.round(intensity * 7) : Math.round(intensity * 3);

  const issuePool: LocalModel['liveIssues'] = [
    { id: `${f.id}-i1`, title: 'Berth congestion rising', detail: `${f.short} approach queue +${Math.round(intensity * 4)} vessels vs baseline`, tier: 'disruption' },
    { id: `${f.id}-i2`, title: 'Weather advisory', detail: 'Elevated swell forecast in the approach corridor over next 36h', tier: 'friction' },
    { id: `${f.id}-i3`, title: 'Feedstock cover tightening', detail: `Crude cover trending toward ${(6 + seeded(base) * 4).toFixed(0)}-day floor`, tier: 'disruption' },
    { id: `${f.id}-i4`, title: 'Deviation cluster detected', detail: 'AIS agent flagged loiter pattern within 80km', tier: 'crisis' },
  ];
  const count = f.status === 'disrupted' ? 4 : f.status === 'at_risk' ? 3 : 1;

  return { density, incidents, incidentCount, densityIndex, vesselsNearby, liveIssues: issuePool.slice(0, count) };
}
