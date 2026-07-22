import { useMemo } from 'react';
import { PolarAngleAxis, RadialBar, RadialBarChart } from 'recharts';
import { Panel } from '@/components/ui/Panel';
import { CountUp } from '@/components/ui/CountUp';
import { useCorridorRisks, useSpr } from '@/hooks/queries';
import { seeded } from '@/lib/format';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { useChartTokens, cssVar } from '@/lib/chartTokens';
import { Trend } from './parts';

/**
 * Grid & Energy Resilience — a radial gauge of overall grid efficiency with Energy
 * Used (MWh) and Reserve / Backup Capacity (MWh) as supporting figures. Efficiency
 * is anchored to the live resilience average so it moves with the rest of the deck.
 */
export function EnergyResilience() {
  const risks = useCorridorRisks();
  const spr = useSpr();
  const reduced = useReducedMotion();
  const t = useChartTokens();

  const model = useMemo(() => {
    const avg = risks.data?.length
      ? risks.data.reduce((a, b) => a + b.hazardScore, 0) / risks.data.length
      : 75;
    const efficiency = Math.round(Math.max(60, Math.min(99, avg * 0.6 + 38)));
    const energyUsed = Math.round(820 + seeded(7) * 240);
    const reserve = Math.round((spr.data?.daysCover ?? 9.5) * 30 + seeded(3) * 40);
    return { efficiency, energyUsed, reserve };
  }, [risks.data, spr.data]);

  const color = model.efficiency >= 85 ? t.tier('optimal') : model.efficiency >= 72 ? t.tier('early_friction') : t.tier('significant_disruption');

  return (
    <Panel
      title="Grid & Energy Resilience"
      ribbon={{ feed: 'LIVE', updatedAt: risks.dataUpdatedAt ? new Date(risks.dataUpdatedAt).toISOString() : undefined }}
      className="h-full"
    >
      <div className="flex items-center gap-4">
        <div className="relative h-32 w-32 shrink-0">
          <RadialBarChart
            width={128}
            height={128}
            cx={64}
            cy={64}
            innerRadius={44}
            outerRadius={62}
            startAngle={90}
            endAngle={-270}
            data={[{ value: model.efficiency, fill: color }]}
            barSize={12}
          >
            <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
            <RadialBar
              background={{ fill: cssVar('--c-rule', 0.35) }}
              dataKey="value"
              cornerRadius={6}
              isAnimationActive={!reduced}
              animationDuration={1000}
            />
          </RadialBarChart>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono text-2xl leading-none tabular-nums" style={{ color }}>
              <CountUp value={model.efficiency} />
            </span>
            <span className="font-mono text-[10px] uppercase tracking-wider text-mute">efficiency</span>
          </div>
        </div>

        <div className="min-w-0 flex-1 space-y-2.5">
          <Figure label="Energy Used" value={model.energyUsed} unit="MWh" delta={-1.4} invert />
          <Figure label="Reserve / Backup" value={model.reserve} unit="MWh" delta={2.1} />
          <div className="flex items-center gap-2 rounded-sm border border-hairline/60 bg-abyss/40 px-2.5 py-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-tier-optimal" aria-hidden />
            <span className="font-mono text-2xs text-mute">Load balanced across {risks.data?.length ?? 4} regions</span>
          </div>
        </div>
      </div>
    </Panel>
  );
}

function Figure({
  label,
  value,
  unit,
  delta,
  invert,
}: {
  label: string;
  value: number;
  unit: string;
  delta: number;
  invert?: boolean;
}) {
  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <span className="eyebrow">{label}</span>
        <Trend delta={delta} suffix="%" invert={invert} />
      </div>
      <p className="font-mono text-lg leading-none tabular-nums text-ink">
        <CountUp value={value} /> <span className="text-2xs text-mute">{unit}</span>
      </p>
    </div>
  );
}
