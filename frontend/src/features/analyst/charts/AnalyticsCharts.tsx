import { useMemo } from 'react';
import {
  Bar,
  BarChart,
  Cell,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Sankey,
  Tooltip,
  Legend,
  XAxis,
  YAxis,
} from 'recharts';
import { Panel } from '@/components/ui/Panel';
import { seeded } from '@/lib/format';
import { tierForScore, tierHex } from '@/lib/riskTiers';
import { useChartTokens, tooltipStyle, chartTokens } from '@/lib/chartTokens';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { FACILITIES } from '@/mocks/data/facilities';

/* ------------------------------------------------------------------ *
 * 1. Horizontal bar — ranked: top highest-risk facilities.
 * ------------------------------------------------------------------ */
export function TopRiskFacilities() {
  const reduced = useReducedMotion();
  const t = useChartTokens();
  const axis = { fill: t.haze, fontSize: 10, fontFamily: 'IBM Plex Mono' };
  const data = useMemo(() => {
    return FACILITIES.map((f, i) => {
      const base = f.status === 'disrupted' ? 66 : f.status === 'at_risk' ? 42 : 20;
      const risk = Math.round(base + seeded(f.id.length * 2.1 + i) * 20);
      return { name: f.short, risk, tier: tierForScore(100 - risk) };
    })
      .sort((a, b) => b.risk - a.risk)
      .slice(0, 6);
  }, []);

  return (
    <Panel title="Highest-Risk Facilities" ribbon={{ feed: 'LIVE', extra: ['RANKED'] }}>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 4, right: 16, bottom: 0, left: 8 }}>
            <XAxis type="number" domain={[0, 100]} tick={axis} axisLine={false} tickLine={false} />
            <YAxis type="category" dataKey="name" tick={axis} width={92} axisLine={false} tickLine={false} />
            <Tooltip cursor={{ fill: 'rgba(255,255,255,0.04)' }} contentStyle={tooltipStyle()} formatter={(v: number) => [`${v}/100`, 'risk index']} />
            <Bar dataKey="risk" radius={[0, 3, 3, 0]} isAnimationActive={!reduced} barSize={16}>
              {data.map((d) => (
                <Cell key={d.name} fill={tierHex(d.tier)} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}

/* ------------------------------------------------------------------ *
 * 2. Radar — multi-metric comparison across the top refineries.
 * ------------------------------------------------------------------ */
const RADAR_AXES = ['Uptime', 'Throughput', 'Safety', 'Crude Cover', 'Low Congestion'] as const;

export function FacilityRadar() {
  const reduced = useReducedMotion();
  const t = useChartTokens();
  const axis = { fill: t.haze, fontSize: 10, fontFamily: 'IBM Plex Mono' };
  const refineries = useMemo(() => FACILITIES.filter((f) => f.type === 'refinery').slice(0, 3), []);

  const data = useMemo(() => {
    return RADAR_AXES.map((axisName, ai) => {
      const row: Record<string, string | number> = { metric: axisName };
      refineries.forEach((f) => {
        row[f.short] = Math.round(55 + seeded(f.id.length * 3 + ai * 7) * 44);
      });
      return row;
    });
  }, [refineries]);

  return (
    <Panel title="Refinery Performance Profile" ribbon={{ feed: 'LIVE', extra: ['MULTI-METRIC'] }}>
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={data} margin={{ top: 8, right: 8, bottom: 8, left: 8 }}>
            <PolarGrid stroke={t.grid} />
            <PolarAngleAxis dataKey="metric" tick={{ ...axis, fontSize: 9 }} />
            <PolarRadiusAxis domain={[0, 100]} tick={false} axisLine={false} />
            {refineries.map((f, i) => (
              <Radar
                key={f.id}
                name={f.short}
                dataKey={f.short}
                stroke={t.categorical[i]}
                fill={t.categorical[i]}
                fillOpacity={0.14}
                strokeWidth={1.5}
                isAnimationActive={!reduced}
              />
            ))}
            <Legend wrapperStyle={{ fontFamily: 'IBM Plex Mono', fontSize: 10, textTransform: 'uppercase', letterSpacing: '0.08em' }} />
            <Tooltip contentStyle={tooltipStyle()} />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    </Panel>
  );
}

/* ------------------------------------------------------------------ *
 * 3. Calendar heatmap — incident density over the past 90 days.
 * ------------------------------------------------------------------ */
export function IncidentCalendar() {
  const t = useChartTokens();
  const model = useMemo(() => {
    const days = 91; // 13 weeks
    const cells = Array.from({ length: days }, (_, i) => {
      const daysAgo = days - 1 - i;
      const d = new Date(Date.now() - daysAgo * 86_400_000);
      // seeded incident count, occasional spikes
      const s = seeded(i * 1.7);
      const spike = seeded(i * 0.37) > 0.9 ? 4 : 0;
      const count = Math.round(s * 3 + spike);
      return { date: d, count, col: Math.floor(i / 7), row: (d.getDay() + 6) % 7 };
    });
    const total = cells.reduce((a, c) => a + c.count, 0);
    const weeks = Math.ceil(days / 7);
    return { cells, total, weeks };
  }, []);

  const cell = 12;
  const gap = 3;
  const w = model.weeks * (cell + gap);
  const h = 7 * (cell + gap);

  function fill(count: number): string {
    const ramp = t.tierRamp; // [optimal, friction, disruption, crisis]
    if (count === 0) return t.grid;
    if (count === 1) return chartTokens(0.5).tierRamp[0];
    if (count <= 2) return chartTokens(0.8).tierRamp[1];
    if (count <= 3) return chartTokens(0.9).tierRamp[2];
    return ramp[3];
  }

  return (
    <Panel title="Incident Density · 90 days" ribbon={{ feed: 'CACHED', extra: [`${model.total} EVENTS`] }}>
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${w + 4} ${h + 4}`} className="h-40 w-full min-w-[22rem]" role="img" aria-label="90-day incident density calendar heatmap">
          {model.cells.map((c, i) => (
            <rect
              key={i}
              x={c.col * (cell + gap) + 2}
              y={c.row * (cell + gap) + 2}
              width={cell}
              height={cell}
              rx={2}
              fill={fill(c.count)}
            >
              <title>{`${c.date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })} — ${c.count} incident${c.count === 1 ? '' : 's'}`}</title>
            </rect>
          ))}
        </svg>
      </div>
      <div className="mt-2 flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-mute">
        <span>less</span>
        {[0, 1, 2, 3, 4].map((n) => (
          <span key={n} className="h-2.5 w-2.5 rounded-[2px]" style={{ background: fill(n) }} aria-hidden />
        ))}
        <span>more</span>
      </div>
    </Panel>
  );
}

/* ------------------------------------------------------------------ *
 * 4. Sankey — supply-chain flow: source → corridor → port → region.
 * ------------------------------------------------------------------ */
const SANKEY_NODES = [
  { name: 'Gulf' }, // 0
  { name: 'W. Africa' }, // 1
  { name: 'Russia/Caspian' }, // 2
  { name: 'Hormuz' }, // 3
  { name: 'Red Sea' }, // 4
  { name: 'Arabian Sea' }, // 5
  { name: 'Malacca' }, // 6
  { name: 'W. Coast Ports' }, // 7
  { name: 'E. Coast Ports' }, // 8
  { name: 'North Grid' }, // 9
  { name: 'West Grid' }, // 10
  { name: 'South Grid' }, // 11
  { name: 'East Grid' }, // 12
];

const SANKEY_LINKS = [
  // sources → corridors
  { source: 0, target: 3, value: 42 },
  { source: 0, target: 5, value: 18 },
  { source: 1, target: 4, value: 14 },
  { source: 1, target: 5, value: 10 },
  { source: 2, target: 6, value: 12 },
  { source: 2, target: 4, value: 8 },
  // corridors → ports
  { source: 3, target: 7, value: 34 },
  { source: 3, target: 8, value: 8 },
  { source: 4, target: 7, value: 16 },
  { source: 5, target: 7, value: 14 },
  { source: 5, target: 8, value: 14 },
  { source: 6, target: 8, value: 12 },
  // ports → grids
  { source: 7, target: 9, value: 24 },
  { source: 7, target: 10, value: 26 },
  { source: 7, target: 11, value: 14 },
  { source: 8, target: 12, value: 20 },
  { source: 8, target: 11, value: 14 },
];

export function SupplyFlowSankey() {
  const t = useChartTokens();
  const data = useMemo(() => ({ nodes: SANKEY_NODES, links: SANKEY_LINKS }), []);
  return (
    <Panel title="Supply Chain Flow" ribbon={{ feed: 'LIVE', extra: ['SOURCE → GRID'] }}>
      <div className="h-72">
        <ResponsiveContainer width="100%" height="100%">
          <Sankey
            data={data}
            nodePadding={16}
            nodeWidth={8}
            margin={{ top: 8, right: 96, bottom: 8, left: 8 }}
            link={{ stroke: t.role.logistics, strokeOpacity: 0.22 }}
            node={<SankeyNode />}
          >
            <Tooltip contentStyle={tooltipStyle()} />
          </Sankey>
        </ResponsiveContainer>
      </div>
      <p className="mt-1 font-mono text-[10px] text-mute">
        Width ∝ modelled crude/product throughput. Bottlenecks concentrate where corridor links narrow.
      </p>
    </Panel>
  );
}

// Custom Sankey node: themed rect + right-aligned label.
interface SankeyNodeProps {
  x?: number;
  y?: number;
  width?: number;
  height?: number;
  index?: number;
  payload?: { name: string };
}
function SankeyNode({ x = 0, y = 0, width = 0, height = 0, payload }: SankeyNodeProps) {
  return (
    <g>
      <rect x={x} y={y} width={width} height={Math.max(2, height)} fill="rgb(var(--c-beacon))" rx={2} />
      <text
        x={x + width + 6}
        y={y + height / 2}
        dominantBaseline="middle"
        className="fill-ink font-mono"
        fontSize={9}
      >
        {payload?.name}
      </text>
    </g>
  );
}
