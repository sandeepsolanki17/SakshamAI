import { Panel } from '@/components/ui/Panel';
import { DataState } from '@/components/ui/states';
import { SkeletonLines } from '@/components/ui/Skeleton';
import { TierBadge } from '@/components/ui/TierBadge';
import { useCorridorRisks } from '@/hooks/queries';
import { CountUp } from '@/components/ui/CountUp';
import { tierColor } from '@/lib/riskTiers';

/** All corridors at a glance — the macro command view's risk mosaic. */
export function CorridorHeatmapMini() {
  const risks = useCorridorRisks();

  return (
    <Panel
      title="Corridor Risk Matrix"
      ribbon={{ feed: 'LIVE', updatedAt: risks.dataUpdatedAt ? new Date(risks.dataUpdatedAt).toISOString() : undefined }}
      className="h-full"
    >
      <DataState
        isLoading={risks.isLoading}
        isError={risks.isError}
        data={risks.data}
        onRetry={() => risks.refetch()}
        loading={<SkeletonLines rows={4} />}
        errorMessage="Corridor risk feed unavailable."
      >
        {(data) => (
          <div className="grid grid-cols-2 gap-2.5">
            {data.map((c) => {
              return (
                <div
                  key={c.corridorId}
                  className="relative overflow-hidden rounded-sm border p-3"
                  style={{
                    borderColor: tierColor(c.riskTier, 0.33),
                    background: tierColor(c.riskTier, 0.06),
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="min-w-0 truncate font-display text-sm font-semibold text-ink">
                      {c.name}
                    </span>
                  </div>
                  <div className="mt-2 flex items-end justify-between">
                    <span
                      className="display-expanded font-mono text-3xl leading-none"
                      style={{ color: tierColor(c.riskTier) }}
                    >
                      <CountUp value={c.hazardScore} />
                    </span>
                    <TierBadge tier={c.riskTier} short />
                  </div>
                  <p className="mt-1.5 font-mono text-2xs text-mute">
                    {c.vesselsAffected} vessel{c.vesselsAffected === 1 ? '' : 's'} deviating
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </DataState>
    </Panel>
  );
}
