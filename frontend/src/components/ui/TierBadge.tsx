import { cn } from '@/lib/cn';
import { tierMeta } from '@/lib/riskTiers';
import type { RiskTier } from '@/types';

const TIER_CLASS: Record<RiskTier, string> = {
  optimal: 'text-tier-optimal border-tier-optimal/40 bg-tier-optimal/10',
  early_friction: 'text-tier-friction border-tier-friction/40 bg-tier-friction/10',
  significant_disruption: 'text-tier-disruption border-tier-disruption/40 bg-tier-disruption/10',
  critical_crisis: 'text-tier-crisis border-tier-crisis/40 bg-tier-crisis/10',
};

export function TierBadge({
  tier,
  short = false,
  className,
}: {
  tier: RiskTier;
  short?: boolean;
  className?: string;
}) {
  const meta = tierMeta(tier);
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-mono text-2xs uppercase tracking-wider',
        TIER_CLASS[tier],
        className,
      )}
    >
      <span className="inline-block h-1.5 w-1.5 rounded-full bg-current" aria-hidden />
      {short ? meta.short : meta.label}
    </span>
  );
}
