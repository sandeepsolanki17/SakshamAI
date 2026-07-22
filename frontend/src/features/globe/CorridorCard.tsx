import { AnimatePresence, motion } from 'framer-motion';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { useNetworkModel } from '@/viz/model';
import { StatusRibbon } from '@/components/ui/StatusRibbon';
import { TierBadge } from '@/components/ui/TierBadge';
import { cn } from '@/lib/cn';
import type { GlobeEntity } from '@/store/selectionStore';

/**
 * Corridor detail card — mirrors VesselHudCard's Stage E layout.
 *
 * Structure is final: StatusRibbon → header → threat map placeholder →
 * stat grid → threat intelligence block → vessel roster placeholder.
 * Stage E replaces placeholder content (threat map, live intel), not UI.
 */
export function CorridorCard({
  entity,
  onClose,
}: {
  entity: GlobeEntity | null;
  onClose: () => void;
}) {
  const reduced = useReducedMotion();
  const model = useNetworkModel();

  const risk =
    entity?.type === 'corridor'
      ? model.risks.find((r) => r.corridorId === entity.id)
      : null;

  const vesselCount =
    entity?.type === 'corridor'
      ? model.vessels.filter((mv) => mv.vessel.corridorId === entity.id).length
      : 0;

  const feedStatus: 'LIVE' | 'DEGRADED' = risk && risk.hazardScore >= 60 ? 'DEGRADED' : 'LIVE';

  return (
    <AnimatePresence>
      {entity?.type === 'corridor' && risk && (
        <motion.aside
          className="absolute right-0 top-0 z-20 flex h-full w-[min(23rem,calc(100vw-1rem))] flex-col border-l border-rule bg-hull/95 backdrop-blur-md"
          initial={reduced ? { opacity: 0 } : { x: '100%', opacity: 0 }}
          animate={reduced ? { opacity: 1 } : { x: 0, opacity: 1 }}
          exit={reduced ? { opacity: 0 } : { x: '100%', opacity: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 28 }}
          role="dialog"
          aria-label={`Corridor — ${risk.name}`}
        >
          <StatusRibbon
            feed={feedStatus}
            extra={['CORRIDOR']}
          />

          <div className="flex-1 overflow-y-auto">
            {/* Header — matches VesselHudCard: type badge + name + close */}
            <div className="flex items-start justify-between gap-2 px-4 pb-2 pt-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-2xs uppercase tracking-wider text-beacon">
                    Chokepoint
                  </span>
                  <h2 className="truncate font-display text-lg font-bold text-ink">{risk.name}</h2>
                </div>
                <p className="font-mono text-2xs uppercase tracking-wider text-haze">
                  {risk.corridorId.replace(/_/g, ' ')} corridor
                </p>
              </div>
              <button
                onClick={onClose}
                className="font-mono text-sm text-haze transition-colors hover:text-ink"
                aria-label="Close corridor card"
              >
                ✕
              </button>
            </div>

            {/* Threat map placeholder — Stage E: heatmap zoom or mini-map */}
            <div className="mx-4 flex h-36 items-center justify-center rounded-sm border border-rule bg-abyss/40">
              <span className="font-mono text-2xs uppercase tracking-wider text-haze/50">
                Corridor threat map
              </span>
            </div>

            <div className="space-y-3 p-4">
              {/* Stats — matches VesselHudCard grid */}
              <div className="grid grid-cols-2 gap-2">
                <Stat
                  label="Hazard Score"
                  value={String(risk.hazardScore)}
                  tone={risk.hazardScore >= 60 ? 'warn' : undefined}
                />
                <Stat label="Risk Tier">
                  <TierBadge tier={risk.riskTier} />
                </Stat>
                <Stat label="Active Vessels" value={String(vesselCount)} />
                <Stat label="Corridor ID" value={risk.corridorId} />
              </div>

              {/* Threat intelligence placeholder — Stage E: live threat feed */}
              <div className="rounded-sm border border-rule bg-abyss/40 p-3">
                <div className="flex items-center justify-between">
                  <span className="eyebrow">Threat Intelligence Agent</span>
                  <span className="rounded-sm border border-rule/40 bg-rule/10 px-2 py-0.5 font-mono text-2xs uppercase tracking-wider text-haze">
                    Pending
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  <Mini label="Score" value={String(risk.hazardScore)} />
                  <Mini label="Vessels" value={String(vesselCount)} />
                  <Mini label="Alerts" value="—" />
                </div>
                <p className="mt-2 text-2xs leading-relaxed text-haze">
                  Corridor-level threat analysis, multi-source risk drivers,
                  and reroute recommendations will be available in the
                  operational HUD.
                </p>
              </div>

              {/* Transit summary placeholder — Stage E: live vessel roster */}
              <div className="rounded-sm border border-rule bg-abyss/40 p-3">
                <div className="flex items-center justify-between font-mono text-2xs">
                  <span className="text-haze">Transit summary</span>
                  <span className="text-ink">{vesselCount} vessels in corridor</span>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <span className="font-mono text-2xs uppercase tracking-wider text-haze">
                    Entry
                  </span>
                  <div className="relative h-1 flex-1 rounded-full bg-steel" />
                  <span className="font-mono text-2xs uppercase tracking-wider text-beacon">
                    Exit
                  </span>
                </div>
              </div>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}

function Stat({
  label,
  value,
  tone,
  children,
}: {
  label: string;
  value?: string;
  tone?: 'warn';
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-sm border border-rule bg-abyss/40 px-2.5 py-2">
      <div className="eyebrow">{label}</div>
      {children ?? (
        <div className={cn('mt-0.5 font-mono text-xs', tone === 'warn' ? 'text-tier-disruption' : 'text-ink')}>
          {value}
        </div>
      )}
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
