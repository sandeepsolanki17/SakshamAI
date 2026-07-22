import { useMemo } from 'react';
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Panel } from '@/components/ui/Panel';
import { seeded } from '@/lib/format';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { useChartTokens, tooltipStyle } from '@/lib/chartTokens';

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

/**
 * On-Time Delivery — weekly bar chart (Mon–Sun) of on-time %, with the week's
 * overall figure. Bars are coloured by band so under-target days read instantly.
 */
export function OnTimeDelivery() {
  const reduced = useReducedMotion();
  const t = useChartTokens();

  const data = useMemo(
    () =>
      DAYS.map((d, i) => {
        const pct = Math.round(82 + seeded(i * 4.4 + 1) * 16);
        return { day: d, pct };
      }),
    [],
  );

  const overall = Math.round(data.reduce((a, b) => a + b.pct, 0) / data.length);

  return (
    <Panel title="On-Time Delivery" className="h-full">
      <div className="mb-2 flex items-baseline justify-between">
        <span className="font-mono text-3xl leading-none tabular-nums text-tier-optimal">
          {overall}
          <span className="text-lg text-mute">%</span>
        </span>
        <span className="font-mono text-2xs text-mute">this week</span>
      </div>
      <div className="h-32">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 6, right: 0, bottom: 0, left: -26 }}>
            <XAxis dataKey="day" tick={{ fill: t.haze, fontSize: 10, fontFamily: 'IBM Plex Mono' }} axisLine={false} tickLine={false} />
            <YAxis domain={[60, 100]} tick={{ fill: t.haze, fontSize: 9, fontFamily: 'IBM Plex Mono' }} axisLine={false} tickLine={false} width={40} />
            <Tooltip
              cursor={{ fill: 'rgba(255,255,255,0.04)' }}
              contentStyle={tooltipStyle()}
              formatter={(v: number) => [`${v}%`, 'On-time']}
            />
            <Bar dataKey="pct" radius={[2, 2, 0, 0]} isAnimationActive={!reduced}>
              {data.map((d) => (
                <Cell key={d.day} fill={d.pct >= 90 ? t.tier('optimal') : d.pct >= 80 ? t.tier('early_friction') : t.tier('significant_disruption')} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}
