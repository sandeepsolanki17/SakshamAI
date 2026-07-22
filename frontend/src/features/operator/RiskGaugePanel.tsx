import { Panel } from '@/components/ui/Panel';
import { Gauge } from '@/components/ui/Gauge';
import { DataState } from '@/components/ui/states';
import { Skeleton } from '@/components/ui/Skeleton';
import { useRiskScore } from '@/hooks/queries';
import { TierScale } from './HazardList';
import type { RiskDriver } from '@/types';

const AGENT_COLOR: Record<RiskDriver['agent'], string> = {
  news: 'bg-signal',
  ais: 'bg-tier-disruption',
  price: 'bg-tier-friction',
  refinery: 'bg-tier-optimal',
};

export function RiskGaugePanel({ routeId }: { routeId: string }) {
  const risk = useRiskScore(routeId);

  return (
    <Panel
      title="Risk Analysis Agent · Fused Hazard"
      ribbon={{
        feed: risk.data?.degraded ? 'DEGRADED' : 'LIVE',
        updatedAt: risk.data?.updatedAt,
        confidence: risk.data?.confidence,
      }}
      accent
      className="h-full"
    >
      <DataState
        isLoading={risk.isLoading}
        isError={risk.isError}
        data={risk.data}
        onRetry={() => risk.refetch()}
        loading={
          <div className="flex flex-col items-center gap-4 py-6">
            <Skeleton className="h-56 w-56 rounded-full" />
            <Skeleton className="h-4 w-40" />
          </div>
        }
        errorMessage="Risk analysis agent is unreachable."
      >
        {(data) => (
          <div className="flex flex-col items-center">
            <Gauge
              score={data.hazardScore}
              confidence={data.confidence}
              degraded={data.degraded}
              size={248}
            />
            <div className="mt-3">
              <TierScale />
            </div>

            <div className="mt-5 w-full">
              <p className="eyebrow mb-2">Signal contributions</p>
              <div className="space-y-2">
                {data.drivers.map((d) => (
                  <div key={d.agent}>
                    <div className="flex items-center justify-between font-mono text-2xs">
                      <span className="text-mute">{d.label}</span>
                      <span className="text-ink tabular-nums">{d.contribution}</span>
                    </div>
                    <div className="mt-1 h-1 overflow-hidden rounded-full bg-elevated">
                      <div
                        className={`h-full rounded-full ${AGENT_COLOR[d.agent]}`}
                        style={{ width: `${Math.min(100, d.contribution)}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </DataState>
    </Panel>
  );
}
