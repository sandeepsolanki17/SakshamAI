import { useMemo } from 'react';
import { Area, AreaChart, ResponsiveContainer, Tooltip } from 'recharts';
import { Panel } from '@/components/ui/Panel';
import { CountUp } from '@/components/ui/CountUp';
import { DataState } from '@/components/ui/states';
import { SkeletonLines } from '@/components/ui/Skeleton';
import { useCorridorRisks } from '@/hooks/queries';
import { cssColor, tierColorKey, tierForScore } from '@/lib/riskTiers';
import { seeded } from '@/lib/format';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { useChartTokens, tooltipStyle, cssVar } from '@/lib/chartTokens';
import { Trend } from './parts';

/**
 * Performance Overview — the headline card. Overall Resilience Score (derived from
 * the fused corridor risk feed) with a 30-day area trend, then three supporting
 * KPIs each with its own delta. This is an Area/sparkline chart per the chart-type
 * map: trend-over-time for the headline KPI.
 */
export function PerformanceOverview() {
  const risks = useCorridorRisks();
  const reduced = useReducedMotion();
  const t = useChartTokens();

  const resilience = risks.data?.length
    ? Math.round(risks.data.reduce((a, b) => a + b.hazardScore, 0) / risks.data.length)
    : 0;

  // 30-day trend that lands on the current resilience value.
  const series = useMemo(() => {
    return Array.from({ length: 30 }, (_, i) => {
      const drift = Math.sin(i / 4) * 6 + (i / 29) * 8;
      const v = Math.max(0, Math.min(100, resilience - 10 + drift + (seeded(i) - 0.5) * 4));
      return { i, v: Math.round(v) };
    });
  }, [resilience]);

  const weekAgo = series[series.length - 8]?.v ?? resilience;
  const delta = resilience - weekAgo;
  const color = cssColor(`--c-tier-${tierColorKey(tierForScore(resilience))}`);

  return (
    <Panel
      title="Performance Overview"
      ribbon={{ feed: 'LIVE', updatedAt: risks.dataUpdatedAt ? new Date(risks.dataUpdatedAt).toISOString() : undefined }}
      className="h-full"
    >
      <DataState
        isLoading={risks.isLoading}
        isError={risks.isError}
        data={risks.data}
        onRetry={() => risks.refetch()}
        loading={<SkeletonLines rows={5} />}
        errorMessage="Resilience feed unavailable."
      >
        {() => (
          <>
            <p className="eyebrow">Overall Resilience Score</p>
            <div className="mt-1 flex items-end gap-3">
              <span className="font-mono text-4xl leading-none tabular-nums" style={{ color }}>
                <CountUp value={resilience} />
                <span className="text-xl text-mute">%</span>
              </span>
              <div className="pb-1">
                <Trend delta={delta} suffix=" pts" />
                <p className="font-mono text-[10px] text-mute">vs last week</p>
              </div>
            </div>

            <div className="mt-3 h-16">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={series} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
                  <defs>
                    <linearGradient id="perfArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={cssVar('--c-tier-optimal', 0.4)} stopOpacity={1} />
                      <stop offset="100%" stopColor={cssVar('--c-tier-optimal', 0.12)} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <Tooltip
                    cursor={{ stroke: t.grid }}
                    contentStyle={tooltipStyle()}
                    labelFormatter={() => ''}
                    formatter={(v: number) => [`${v}%`, 'Resilience']}
                  />
                  <Area type="monotone" dataKey="v" stroke={t.role.healthy} strokeWidth={1.5} fill="url(#perfArea)" isAnimationActive={!reduced} />
                </AreaChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-3 grid grid-cols-3 gap-2 border-t border-hairline/60 pt-3">
              <SubMetric label="On-Time Delivery" value="92.4%" delta={1.6} />
              <SubMetric label="Avg Response" value="5.8h" delta={-0.9} invert />
              <SubMetric label="Shipments" value="1,284" delta={37} />
            </div>
          </>
        )}
      </DataState>
    </Panel>
  );
}

function SubMetric({
  label,
  value,
  delta,
  invert,
}: {
  label: string;
  value: string;
  delta: number;
  invert?: boolean;
}) {
  return (
    <div>
      <p className="eyebrow truncate">{label}</p>
      <p className="mt-0.5 font-mono text-base leading-none tabular-nums text-ink">{value}</p>
      <Trend delta={delta} invert={invert} className="mt-0.5" />
    </div>
  );
}
