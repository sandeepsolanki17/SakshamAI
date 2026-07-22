import { Panel } from '@/components/ui/Panel';
import { DataState } from '@/components/ui/states';
import { CountUp } from '@/components/ui/CountUp';
import { Skeleton } from '@/components/ui/Skeleton';
import { useSpr } from '@/hooks/queries';
import { cn } from '@/lib/cn';

/** Strategic reserve cover shown as a depleting countdown-style indicator. */
export function SprReservePanel() {
  const spr = useSpr();

  return (
    <Panel
      title="Strategic Petroleum Reserve · Cover"
      ribbon={{ feed: 'LIVE', updatedAt: spr.dataUpdatedAt ? new Date(spr.dataUpdatedAt).toISOString() : undefined }}
      className="h-full"
    >
      <DataState
        isLoading={spr.isLoading}
        isError={spr.isError}
        data={spr.data}
        onRetry={() => spr.refetch()}
        loading={<Skeleton className="h-32 w-full" />}
        errorMessage="Reserve telemetry unavailable."
      >
        {(data) => {
          const pct = Math.min(100, (data.daysCover / data.targetDays) * 100);
          const low = data.daysCover < data.targetDays * 0.85;
          const colorClass = low ? 'text-tier-friction' : 'text-tier-optimal';
          const barClass = low ? 'bg-tier-friction' : 'bg-tier-optimal';
          return (
            <div>
              <div className="flex items-end justify-between">
                <div>
                  <div className={cn('display-expanded font-mono text-5xl leading-none', colorClass)}>
                    <CountUp value={data.daysCover} decimals={1} />
                  </div>
                  <p className="mt-1 font-mono text-2xs uppercase tracking-wider text-mute">
                    days of cover · target {data.targetDays}d
                  </p>
                </div>
                <div className="text-right">
                  <div className="font-mono text-lg text-ink">{data.volumeMmbbl.toFixed(1)}</div>
                  <p className="font-mono text-2xs uppercase tracking-wider text-mute">MM bbl</p>
                </div>
              </div>

              {/* Depleting bar. The fill is scaled so the target sits at 90%
                  of the track — the marker is visible inside the bar instead
                  of clipping against its right edge at left:100%. */}
              <div className="relative mt-4 h-2.5 overflow-hidden rounded-full bg-elevated">
                <div
                  className={cn('h-full rounded-full transition-all duration-700', barClass)}
                  style={{ width: `${pct * 0.9}%` }}
                />
                <div
                  className="absolute top-0 h-full w-px bg-ink/50"
                  style={{ left: '90%' }}
                  aria-hidden
                />
              </div>
              <div className="mt-2 flex items-center justify-between font-mono text-2xs text-mute">
                <span>drawdown {data.drawdownPerDay.toFixed(2)} d/day</span>
                <span className={colorClass}>{low ? 'below target' : 'within target'}</span>
              </div>
            </div>
          );
        }}
      </DataState>
    </Panel>
  );
}
