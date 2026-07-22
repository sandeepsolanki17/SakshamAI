import { AnimatePresence, motion } from 'framer-motion';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { useNetworkModel } from '@/viz/model';
import { StatusRibbon } from '@/components/ui/StatusRibbon';
import { TierBadge } from '@/components/ui/TierBadge';
import { cn } from '@/lib/cn';
import type { GlobeEntity } from '@/store/selectionStore';
import type { TierKey } from '@/viz/palette';
import type { RiskTier } from '@/types';

/** Map palette TierKey → domain RiskTier for TierBadge. */
const TIER_TO_RISK: Record<TierKey, RiskTier> = {
  optimal: 'optimal',
  friction: 'early_friction',
  disruption: 'significant_disruption',
  crisis: 'critical_crisis',
};

const STATUS_FEED: Record<string, 'LIVE' | 'DEGRADED'> = {
  normal: 'LIVE',
  at_risk: 'DEGRADED',
  disrupted: 'DEGRADED',
};

/**
 * Facility detail card — mirrors VesselHudCard's Stage E layout.
 *
 * Structure is final: StatusRibbon → header → photo placeholder → stat grid →
 * intelligence block → corridor link. Stage E replaces placeholder content
 * (photo, intelligence prose, live feeds), not the UI skeleton.
 */
export function FacilityCard({
  entity,
  onClose,
}: {
  entity: GlobeEntity | null;
  onClose: () => void;
}) {
  const reduced = useReducedMotion();
  const model = useNetworkModel();

  const mf =
    entity?.type === 'facility'
      ? model.facilities.find((f) => f.facility.id === entity.id)
      : null;
  const f = mf?.facility ?? null;

  return (
    <AnimatePresence>
      {entity?.type === 'facility' && f && mf && (
        <motion.aside
          className="absolute right-0 top-0 z-20 flex h-full w-[min(23rem,calc(100vw-1rem))] flex-col border-l border-rule bg-hull/95 backdrop-blur-md"
          initial={reduced ? { opacity: 0 } : { x: '100%', opacity: 0 }}
          animate={reduced ? { opacity: 1 } : { x: 0, opacity: 1 }}
          exit={reduced ? { opacity: 0 } : { x: '100%', opacity: 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 28 }}
          role="dialog"
          aria-label={`Facility — ${f.name}`}
        >
          <StatusRibbon
            feed={STATUS_FEED[f.status] ?? 'LIVE'}
            extra={[f.type.toUpperCase()]}
          />

          <div className="flex-1 overflow-y-auto">
            {/* Header — matches VesselHudCard: flag/type badge + name + close */}
            <div className="flex items-start justify-between gap-2 px-4 pb-2 pt-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-2xs uppercase tracking-wider text-beacon">
                    {f.state}
                  </span>
                  <h2 className="truncate font-display text-lg font-bold text-ink">{f.name}</h2>
                </div>
                <p className="font-mono text-2xs uppercase tracking-wider text-haze">
                  {f.type} · {f.short}
                </p>
              </div>
              <button
                onClick={onClose}
                className="font-mono text-sm text-haze transition-colors hover:text-ink"
                aria-label="Close facility card"
              >
                ✕
              </button>
            </div>

            {/* Photo placeholder — Stage E: satellite/street-level image */}
            <div className="mx-4 flex h-36 items-center justify-center rounded-sm border border-rule bg-abyss/40">
              <span className="font-mono text-2xs uppercase tracking-wider text-haze/50">
                Satellite imagery
              </span>
            </div>

            <div className="space-y-3 p-4">
              {/* Nav stats — matches VesselHudCard grid */}
              <div className="grid grid-cols-2 gap-2">
                <Stat label="Throughput" value={f.throughput} />
                <Stat
                  label="Status"
                  value={f.status.replace('_', ' ')}
                  tone={f.status !== 'normal' ? 'warn' : undefined}
                />
                <Stat label="Tier">
                  <TierBadge tier={TIER_TO_RISK[mf.tier]} short />
                </Stat>
                {f.corridorId && (
                  <Stat label="Corridor" value={f.corridorId.replace(/_/g, ' ')} />
                )}
              </div>

              {/* Intelligence placeholder — Stage E: live refinery intelligence */}
              <div className="rounded-sm border border-rule bg-abyss/40 p-3">
                <div className="flex items-center justify-between">
                  <span className="eyebrow">Refinery Intelligence Agent</span>
                  <span className="rounded-sm border border-rule/40 bg-rule/10 px-2 py-0.5 font-mono text-2xs uppercase tracking-wider text-haze">
                    Pending
                  </span>
                </div>
                <div className="mt-2 grid grid-cols-3 gap-2">
                  <Mini label="Capacity" value={f.throughput.split(' ')[0]} />
                  <Mini label="Utilization" value="—" />
                  <Mini label="Risk" value="—" />
                </div>
                <p className="mt-2 text-2xs leading-relaxed text-haze">
                  Detailed crude-slate compatibility, utilization telemetry, and
                  maintenance schedule intelligence will be available in the
                  operational HUD.
                </p>
              </div>

              {/* Supply chain link placeholder — Stage E: connected routes */}
              <div className="rounded-sm border border-rule bg-abyss/40 p-3">
                <div className="flex items-center justify-between font-mono text-2xs">
                  <span className="text-haze">Connected routes</span>
                  <span className="text-ink">— vessels inbound</span>
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <span className="font-mono text-2xs uppercase tracking-wider text-haze">
                    Supply
                  </span>
                  <div className="relative h-1 flex-1 rounded-full bg-steel" />
                  <span className="font-mono text-2xs uppercase tracking-wider text-beacon">
                    {f.short}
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
        <div className={cn('mt-0.5 font-mono text-xs capitalize', tone === 'warn' ? 'text-tier-disruption' : 'text-ink')}>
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
