import { Panel } from '@/components/ui/Panel';
import { DataState, EmptyState } from '@/components/ui/states';
import { TierBadge } from '@/components/ui/TierBadge';
import { useCorridorRisks, useVessels } from '@/hooks/queries';
import { fmtAgo } from '@/lib/format';
import { cn } from '@/lib/cn';
import type { DeviationType } from '@/types';

const DEV_LABEL: Record<DeviationType, string> = {
  speed_drop: 'Speed drop',
  course_change: 'Course change',
  loiter: 'Loitering',
  reroute: 'Reroute',
  ais_gap: 'AIS gap',
};

/** Active hazard list — live vessel deviations feeding the fused score. */
export function HazardList() {
  const vessels = useVessels();
  const risks = useCorridorRisks();

  const corridorName = (id: string) =>
    risks.data?.find((r) => r.corridorId === id)?.name ?? id;

  return (
    <Panel
      title="Active Hazards · AIS Agent"
      ribbon={{ feed: 'LIVE', updatedAt: vessels.dataUpdatedAt ? new Date(vessels.dataUpdatedAt).toISOString() : undefined }}
      className="h-full"
      action={
        vessels.data && (
          <span className="font-mono text-2xs text-mute">
            {vessels.data.filter((v) => v.deviation).length} active
          </span>
        )
      }
    >
      <DataState
        isLoading={vessels.isLoading}
        isError={vessels.isError}
        data={vessels.data}
        onRetry={() => vessels.refetch()}
        isEmpty={(d) => d.filter((v) => v.deviation).length === 0}
        empty={
          <EmptyState
            title="No active deviations"
            message="All tracked vessels are within nominal speed and course baselines."
            icon={<span className="font-mono text-2xl text-tier-optimal">✓</span>}
          />
        }
      >
        {(data) => {
          const deviations = data
            .filter((v) => v.deviation)
            .sort((a, b) => (b.deviation!.magnitude - a.deviation!.magnitude));
          return (
            <ul className="max-h-[26rem] space-y-2 overflow-y-auto pr-1">
              {deviations.map((v) => {
                const dev = v.deviation!;
                const critical = dev.magnitude > 0.66;
                return (
                  <li
                    key={v.id}
                    className="flex items-center gap-3 rounded-sm border border-hairline bg-void/40 p-2.5"
                  >
                    <span
                      className={cn(
                        'inline-block h-2 w-2 shrink-0 rounded-full',
                        critical ? 'bg-tier-crisis' : 'bg-tier-disruption',
                      )}
                      aria-hidden
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="truncate font-display text-sm font-semibold text-ink">
                          {v.name}
                        </span>
                        <span className="font-mono text-2xs text-mute">{v.vesselClass}</span>
                      </div>
                      <p className="font-mono text-2xs text-mute">
                        {DEV_LABEL[dev.type]} · {corridorName(v.corridorId)} · {fmtAgo(dev.detectedAt)} ago
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <div className="font-mono text-sm tabular-nums text-ink">
                        {(dev.magnitude * 100).toFixed(0)}%
                      </div>
                      <div className="font-mono text-2xs text-mute">
                        {dev.currentSpeed.toFixed(0)}/{dev.baselineSpeed}kn
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          );
        }}
      </DataState>
    </Panel>
  );
}

/** Compact tier legend shown under the gauge. */
export function TierScale() {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2">
      <TierBadge tier="critical_crisis" short />
      <TierBadge tier="significant_disruption" short />
      <TierBadge tier="early_friction" short />
      <TierBadge tier="optimal" short />
    </div>
  );
}
