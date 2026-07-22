import { AnimatePresence, motion } from 'framer-motion';
import { Area, AreaChart, ResponsiveContainer, Tooltip, YAxis } from 'recharts';
import { useVessels, useVesselIntel } from '@/hooks/queries';
import { VesselImage } from '@/components/media/VesselImage';
import { StatusRibbon } from '@/components/ui/StatusRibbon';

import { SkeletonLines } from '@/components/ui/Skeleton';
import { fmtLatLon, fmtTime } from '@/lib/format';
import { useChartTokens, tooltipStyle } from '@/lib/chartTokens';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { cn } from '@/lib/cn';
import type { VesselIntel } from '@/types';

const VERDICT_STYLE: Record<VesselIntel['verdict'], string> = {
  pass: 'text-tier-optimal border-tier-optimal/40 bg-tier-optimal/10',
  marginal: 'text-tier-friction border-tier-friction/40 bg-tier-friction/10',
  fail: 'text-tier-crisis border-tier-crisis/40 bg-tier-crisis/10',
};

/**
 * Vessel detail card — MarineTraffic anatomy inverted into the dark HUD register:
 * photo, header, quick actions, crude compatibility intel, origin→dest progress,
 * and Past-track / Route-forecast secondary actions. Overlays the globe without
 * losing map context.
 */
export function VesselHudCard({
  vesselId,
  onClose,
}: {
  vesselId: string | null;
  onClose: () => void;
}) {
  const reduced = useReducedMotion();
  const t = useChartTokens();
  const vessels = useVessels();
  const intel = useVesselIntel(vesselId);
  const vessel = vessels.data?.find((v) => v.id === vesselId) ?? null;

  return (
    <AnimatePresence>
      {vesselId && (
        <motion.aside
          className="absolute right-0 top-0 z-20 flex h-full w-[min(23rem,calc(100vw-1rem))] flex-col border-l border-rule bg-hull/95 backdrop-blur-md"
          initial={reduced ? { opacity: 0 } : { x: '100%', opacity: 0 }}
          animate={reduced ? { opacity: 1 } : { x: 0, opacity: 1 }}
          exit={reduced ? { opacity: 0 } : { x: '100%', opacity: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 28 }}
          role="dialog"
          aria-label={vessel ? `Vessel tracking — ${vessel.name}` : 'Vessel tracking'}
        >
          <StatusRibbon
            feed={vessel?.deviation ? 'DEGRADED' : 'LIVE'}
            updatedAt={vessel?.history.at(-1)?.t}
            extra={vessel ? [`IMO ${vessel.imo}`] : undefined}
          />

          {!vessel ? (
            <div className="p-4">
              <SkeletonLines rows={6} />
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto">
              <div className="flex items-start justify-between gap-2 px-4 pb-2 pt-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-2xs uppercase tracking-wider text-beacon">
                      {vessel.flag}
                    </span>
                    <h2 className="truncate font-display text-lg font-bold text-ink">{vessel.name}</h2>
                  </div>
                  <p className="font-mono text-2xs uppercase tracking-wider text-haze">
                    {vessel.vesselClass} · {vessel.cargo}
                  </p>
                </div>
                <button
                  onClick={onClose}
                  className="font-mono text-sm text-haze transition-colors hover:text-ink"
                  aria-label="Close vessel card"
                >
                  ✕
                </button>
              </div>

              {/* Photo */}
              <VesselImage vesselClass={vessel.vesselClass} className="mx-4 h-36 rounded-sm border border-rule" />

              <div className="space-y-3 p-4">
                {/* Nav stats */}
                <div className="grid grid-cols-2 gap-2">
                  <Stat label="Position" value={fmtLatLon(vessel.lat, vessel.lon)} />
                  <Stat label="Heading" value={`${Math.round(vessel.heading)}°`} />
                  <Stat
                    label="Speed"
                    value={`${vessel.speed.toFixed(1)} kn`}
                    tone={vessel.deviation ? 'warn' : undefined}
                  />
                  <Stat label="Baseline" value={`${vessel.baselineSpeed} kn`} />
                </div>

                {/* Crude compatibility intel */}
                {intel.data && <CompatBlock intel={intel.data} />}

                {/* Route + ETA + progress */}
                {intel.data && (
                  <div className="rounded-sm border border-rule bg-abyss/40 p-3">
                    <div className="flex items-center justify-between font-mono text-2xs">
                      <span className="text-haze">{intel.data.corridorName}</span>
                      <span className="text-ink">ETA {intel.data.etaDays}d</span>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <span className="font-mono text-2xs uppercase tracking-wider text-haze">Sea</span>
                      <div className="relative h-1 flex-1 rounded-full bg-steel">
                        {/* Progress derived from remaining ETA against a nominal
                            18-day passage — not a hardcoded percentage. */}
                        {(() => {
                          const pct = Math.round(
                            Math.min(94, Math.max(6, (1 - intel.data.etaDays / 18) * 100)),
                          );
                          return (
                            <>
                              <div
                                className="absolute inset-y-0 left-0 rounded-full bg-beacon"
                                style={{ width: `${pct}%` }}
                              />
                              <span
                                className="absolute top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full border border-abyss bg-beacon"
                                style={{ left: `${pct}%` }}
                                aria-hidden
                              />
                            </>
                          );
                        })()}
                      </div>
                      <span className="font-mono text-2xs uppercase tracking-wider text-beacon">
                        {intel.data.destPort}
                      </span>
                    </div>
                  </div>
                )}

                {/* Speed history */}
                <div>
                  <p className="eyebrow mb-1.5">Speed history</p>
                  <div className="h-24 rounded-sm border border-rule bg-abyss/40 p-1.5">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={vessel.history} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                        <defs>
                          <linearGradient id="vspd" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor={t.role.logistics} stopOpacity={0.5} />
                            <stop offset="100%" stopColor={t.role.logistics} stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <YAxis domain={[0, 22]} width={22} tick={{ fill: t.haze, fontSize: 9, fontFamily: 'IBM Plex Mono' }} axisLine={false} tickLine={false} />
                        <Tooltip
                          contentStyle={{ ...tooltipStyle(), fontFamily: 'IBM Plex Mono' }}
                          labelFormatter={(v) => fmtTime(v as string)}
                          formatter={(v: number) => [`${v.toFixed(1)} kn`, 'speed']}
                        />
                        <Area type="monotone" dataKey="speed" stroke={t.role.logistics} strokeWidth={1.5} fill="url(#vspd)" isAnimationActive={!reduced} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

              </div>
            </div>
          )}
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

function CompatBlock({ intel }: { intel: VesselIntel }) {
  return (
    <div className="rounded-sm border border-rule bg-abyss/40 p-3">
      <div className="flex items-center justify-between">
        <span className="eyebrow">Refinery Intelligence Agent</span>
        <span
          className={cn(
            'rounded-sm border px-2 py-0.5 font-mono text-2xs uppercase tracking-wider',
            VERDICT_STYLE[intel.verdict],
          )}
        >
          {intel.verdict}
        </span>
      </div>
      <div className="mt-2 grid grid-cols-3 gap-2">
        <Mini label="Sulfur" value={`${intel.sulfurPct}%`} />
        <Mini label="API°" value={`${intel.apiGravity}`} />
        <Mini label="Match" value={`${intel.matchScore}%`} />
      </div>
      <p className="mt-2 text-2xs leading-relaxed text-haze">{intel.plainLine}</p>
      <p className="mt-1 font-mono text-2xs text-ink">→ {intel.destPlantName}</p>
    </div>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: 'warn' }) {
  return (
    <div className="rounded-sm border border-rule bg-abyss/40 px-2.5 py-2">
      <div className="eyebrow">{label}</div>
      <div className={cn('mt-0.5 font-mono text-xs', tone === 'warn' ? 'text-tier-disruption' : 'text-ink')}>
        {value}
      </div>
    </div>
  );
}

function Mini({ label, value }: { label: string; value: string }) {
  return (
    <div className="text-center">
      <div className="font-mono text-sm text-ink">{value}</div>
      <div className="eyebrow">{label}</div>
    </div>
  );
}
