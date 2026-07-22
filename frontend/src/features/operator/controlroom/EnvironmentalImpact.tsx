import { useMemo } from 'react';
import { Cell, Pie, PieChart, ResponsiveContainer } from 'recharts';
import { Panel } from '@/components/ui/Panel';
import { CountUp } from '@/components/ui/CountUp';
import { seeded } from '@/lib/format';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { useChartTokens, cssVar } from '@/lib/chartTokens';

/**
 * Environmental Impact — a donut of CO₂ saved (tons) via optimized routing, with
 * real-world equivalence stats beneath (cars off the road, trees-planted equiv).
 */
export function EnvironmentalImpact() {
  const reduced = useReducedMotion();
  const t = useChartTokens();

  const model = useMemo(() => {
    const saved = 3200 + Math.round(seeded(9) * 900); // tons CO2 this quarter
    const target = 5000;
    const cars = Math.round(saved / 4.6); // ~4.6 t CO2 / car / yr
    const trees = Math.round(saved / 0.021); // ~21 kg CO2 / tree / yr
    return { saved, target, cars, trees, pct: Math.round((saved / target) * 100) };
  }, []);

  const donut = [
    { name: 'saved', value: model.saved },
    { name: 'remaining', value: Math.max(0, model.target - model.saved) },
  ];

  return (
    <Panel title="Environmental Impact" className="h-full">
      <div className="flex items-center gap-3">
        <div className="relative h-28 w-28 shrink-0">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={donut}
                dataKey="value"
                innerRadius={38}
                outerRadius={54}
                startAngle={90}
                endAngle={-270}
                stroke="none"
                isAnimationActive={!reduced}
              >
                <Cell fill={t.categorical[0]} />
                <Cell fill={cssVar('--c-rule', 0.35)} />
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="font-mono text-lg leading-none tabular-nums text-tier-optimal">
              <CountUp value={model.saved} />
            </span>
            <span className="font-mono text-[10px] uppercase tracking-wider text-mute">t CO₂ saved</span>
          </div>
        </div>

        <div className="min-w-0 flex-1 space-y-2">
          <Equivalence icon="🚗" value={model.cars} label="cars off road / yr" />
          <Equivalence icon="🌳" value={model.trees} label="trees planted equiv." />
          <p className="font-mono text-[10px] text-mute">
            {model.pct}% of quarterly reduction target
          </p>
        </div>
      </div>
    </Panel>
  );
}

function Equivalence({ icon, value, label }: { icon: string; value: number; label: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-base" aria-hidden>{icon}</span>
      <div className="min-w-0">
        <p className="font-mono text-sm leading-none tabular-nums text-ink">
          <CountUp value={value} />
        </p>
        <p className="truncate font-mono text-[10px] text-mute">{label}</p>
      </div>
    </div>
  );
}
