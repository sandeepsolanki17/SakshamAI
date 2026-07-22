import { useMemo, useState, useCallback } from 'react';
import {
  Area,
  AreaChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  ReferenceLine,
} from 'recharts';
import { Page, PageHeader } from '@/components/layout/PageHeader';
import { Panel } from '@/components/ui/Panel';
import { cn } from '@/lib/cn';
import { useChartTokens, tooltipStyle } from '@/lib/chartTokens';
import { cssColor } from '@/lib/riskTiers';
import {
  SCENARIOS,
  OUTLOOK,
  DIRECTIVE_IMPACTS,
  INCIDENT_SNAPSHOTS,
  buildHazardForecast,
  compareScenarios,
  type OutlookRange,
  type ScenarioId,
} from './scenarios';

type Mode = 'outlook' | 'scenarios' | 'forecast' | 'impact' | 'incidents' | 'blackswan';

const MODES: { id: Mode; label: string; hint: string }[] = [
  { id: 'outlook',   label: 'Strategic Outlook',    hint: '24h · 72h · 7d posture' },
  { id: 'scenarios', label: 'Scenario Comparison',  hint: 'A vs B trade-space' },
  { id: 'forecast',  label: 'Risk Forecast',        hint: 'Confidence-banded projection' },
  { id: 'impact',    label: 'Decision Impact',      hint: 'Directive → projected outcome' },
  { id: 'incidents', label: 'Multi-Incident',       hint: 'Progression & confidence evolution' },
  { id: 'blackswan', label: 'Black Swan',           hint: 'Low-prob · high-impact compounds' },
];

/**
 * U6 — Foresight workspace. Not another dashboard; an anticipation surface.
 * Five modes share one shell: outlook (24/72h/7d), scenario compare, risk
 * forecast with confidence bands, decision-impact projection, and multi-
 * incident progression. All figures are simulated demo data.
 */
export function ForesightWorkspace() {
  const [mode, setMode] = useState<Mode>('outlook');

  return (
    <Page>
      <PageHeader
        eyebrow="Advanced Intelligence · Foresight"
        title="Anticipation Workspace"
      >
        <span className="rounded-sm border border-hairline bg-surface/70 px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-mute">
          Simulated · demo dataset
        </span>
      </PageHeader>

      {/* Mode ribbon */}
      <nav
        className="mb-4 flex flex-wrap gap-1.5 rounded-sm border border-hairline bg-surface/60 p-1"
        aria-label="Foresight modes"
      >
        {MODES.map((m) => (
          <button
            key={m.id}
            type="button"
            aria-pressed={mode === m.id}
            onClick={() => setMode(m.id)}
            className={cn(
              'group flex-1 rounded-sm px-3 py-2 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-signal',
              mode === m.id ? 'bg-abyss/60 shadow-e1' : 'hover:bg-abyss/40',
            )}
          >
            <span
              className={cn(
                'block font-mono text-[10px] uppercase tracking-ribbon',
                mode === m.id ? 'text-signal' : 'text-mute',
              )}
            >
              {m.label}
            </span>
            <span className="mt-0.5 block font-mono text-[10px] text-mute">
              {m.hint}
            </span>
          </button>
        ))}
      </nav>

      {mode === 'outlook'   && <OutlookPane />}
      {mode === 'scenarios' && <ScenarioPane />}
      {mode === 'forecast'  && <ForecastPane />}
      {mode === 'impact'    && <ImpactPane />}
      {mode === 'incidents' && <IncidentPane />}
      {mode === 'blackswan' && <BlackSwanPane />}
    </Page>
  );
}

/* ================================================================== */
/* Mode: Strategic Outlook                                             */
/* ================================================================== */

function OutlookPane() {
  const [range, setRange] = useState<OutlookRange>('72h');
  const b = OUTLOOK[range];
  const postureColor =
    b.posture === 'crisis' ? cssColor('--c-tier-crisis')
    : b.posture === 'elevated' ? cssColor('--c-tier-friction')
    : cssColor('--c-tier-optimal');

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
      <div className="xl:col-span-8 space-y-4">
        <Panel title="Strategic Outlook" ribbon={{ feed: 'LIVE', updatedAt: new Date().toISOString() }}>
          <div className="mb-4 flex flex-wrap items-center gap-2">
            {(['24h', '72h', '7d'] as OutlookRange[]).map((r) => (
              <button
                key={r}
                type="button"
                aria-pressed={range === r}
                onClick={() => setRange(r)}
                className={cn(
                  'rounded-sm border px-3 py-1.5 font-mono text-[10px] uppercase tracking-ribbon transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-signal',
                  range === r
                    ? 'border-signal/60 bg-signal/10 text-signal'
                    : 'border-hairline bg-surface/60 text-mute hover:border-signal/40 hover:text-ink',
                )}
              >
                Next {r}
              </button>
            ))}
            <span className="ml-auto flex items-center gap-2">
              <span
                className="inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-mono text-[10px] uppercase tracking-ribbon"
                style={{ borderColor: postureColor, color: postureColor }}
              >
                <span className="h-1.5 w-1.5 rounded-full" style={{ background: postureColor }} />
                {b.posture}
              </span>
              <ConfidenceMeter value={b.confidence} />
            </span>
          </div>

          <p className="text-sm leading-relaxed text-ink">{b.headline}</p>

          <div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-4">
            {b.indicators.map((i) => (
              <div key={i.label} className="rounded-sm border border-hairline bg-surface/60 px-3 py-2">
                <p className="font-mono text-[10px] uppercase tracking-wider text-mute">{i.label}</p>
                <p className="mt-1 flex items-baseline gap-1 font-mono text-sm text-ink tabular-nums">
                  {i.value}
                  <DeltaGlyph d={i.delta} />
                </p>
              </div>
            ))}
          </div>
        </Panel>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Panel title="Opportunities">
            <BulletList items={b.opportunities} tone="opportunity" />
          </Panel>
          <Panel title="Risks">
            <BulletList items={b.risks} tone="risk" />
          </Panel>
        </div>
      </div>

      <div className="xl:col-span-4">
        <Panel title="Recommended Postures" accent>
          <ol className="space-y-3">
            {b.recommendations.map((r, i) => (
              <li key={i} className="flex gap-3">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-sm bg-signal/15 font-mono text-[10px] tabular-nums text-signal">
                  {i + 1}
                </span>
                <p className="text-2xs leading-relaxed text-ink">{r}</p>
              </li>
            ))}
          </ol>
          <p className="mt-4 border-t border-hairline/60 pt-3 font-mono text-[10px] uppercase tracking-wider text-mute">
            Uncertainty grows with the window · re-check after each decision
          </p>
        </Panel>
      </div>
    </div>
  );
}

/* ================================================================== */
/* Mode: Scenario A vs B                                               */
/* ================================================================== */

function ScenarioPane() {
  const [a, setA] = useState<ScenarioId>('hormuz-open');
  const [b, setB] = useState<ScenarioId>('hormuz-disrupt');
  const rows = useMemo(() => compareScenarios(a, b), [a, b]);
  const A = SCENARIOS.find((s) => s.id === a)!;
  const B = SCENARIOS.find((s) => s.id === b)!;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <ScenarioCard side="A" scenario={A} value={a} onChange={setA} />
      <ScenarioCard side="B" scenario={B} value={b} onChange={setB} />

      <div className="lg:col-span-2">
        <Panel title="Trade-space">
          <table className="w-full">
            <caption className="sr-only">Scenario A vs B — six-axis trade comparison</caption>
            <thead>
              <tr className="border-b border-hairline/70">
                <th className="py-2 text-left font-mono text-[10px] uppercase tracking-wider text-mute">Metric</th>
                <th className="py-2 text-right font-mono text-[10px] uppercase tracking-wider text-mute">Scenario A</th>
                <th className="py-2 text-right font-mono text-[10px] uppercase tracking-wider text-mute">Scenario B</th>
                <th className="py-2 pl-4 text-left font-mono text-[10px] uppercase tracking-wider text-mute">Delta</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => {
                const raw = r.b - r.a;
                const better = r.invert ? raw < 0 : raw > 0;
                const worse = r.invert ? raw > 0 : raw < 0;
                const tone = better ? cssColor('--c-tier-optimal')
                  : worse ? cssColor('--c-tier-crisis')
                  : cssColor('--c-haze');
                const pctA = clampPct(r.a, r.a, r.b);
                const pctB = clampPct(r.b, r.a, r.b);
                return (
                  <tr key={r.label} className="border-b border-hairline/40 last:border-b-0">
                    <td className="py-2 pr-3 text-2xs text-ink">{r.label}</td>
                    <td className="py-2 text-right font-mono text-2xs tabular-nums text-ink">
                      {r.a}{r.unit ?? ''}
                    </td>
                    <td className="py-2 text-right font-mono text-2xs tabular-nums text-ink">
                      {r.b}{r.unit ?? ''}
                    </td>
                    <td className="py-2 pl-4">
                      <div className="flex items-center gap-2">
                        <div className="relative h-1.5 w-32 overflow-hidden rounded-full bg-rule/50">
                          <div className="absolute inset-y-0 left-0 rounded-full bg-mute/60" style={{ width: `${pctA}%` }} />
                          <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${pctB}%`, background: tone, opacity: 0.85 }} />
                        </div>
                        <span className="font-mono text-[10px] tabular-nums" style={{ color: tone }}>
                          {raw > 0 ? '+' : ''}{Math.round(raw * 10) / 10}{r.unit ?? ''}
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <p className="mt-3 font-mono text-[10px] uppercase tracking-wider text-mute">
            Green = Scenario B better · red = Scenario B worse · direction reversed for invert-metrics
          </p>
        </Panel>
      </div>
    </div>
  );
}

function ScenarioCard({
  side, scenario, value, onChange,
}: {
  side: 'A' | 'B';
  scenario: typeof SCENARIOS[number];
  value: ScenarioId;
  onChange: (id: ScenarioId) => void;
}) {
  const tone =
    scenario.posture === 'crisis' ? cssColor('--c-tier-crisis')
    : scenario.posture === 'elevated' ? cssColor('--c-tier-friction')
    : cssColor('--c-tier-optimal');
  return (
    <Panel
      title={`Scenario ${side}`}
      action={
        <select
          aria-label={`Choose scenario ${side}`}
          value={value}
          onChange={(e) => onChange(e.target.value as ScenarioId)}
          className="rounded-sm border border-hairline bg-abyss px-2 py-1 font-mono text-[10px] uppercase tracking-wider text-ink focus:border-signal focus:outline-none"
        >
          {SCENARIOS.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
      }
    >
      <div className="flex items-center gap-2">
        <span
          className="inline-flex items-center gap-1.5 rounded-sm border px-2 py-0.5 font-mono text-[10px] uppercase tracking-ribbon"
          style={{ borderColor: tone, color: tone }}
        >
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: tone }} />
          {scenario.posture}
        </span>
        <span className="font-mono text-[10px] uppercase tracking-wider text-mute">
          Probability {scenario.probability}%
        </span>
      </div>
      <p className="mt-3 text-2xs leading-relaxed text-ink">{scenario.narrative}</p>
    </Panel>
  );
}

/* ================================================================== */
/* Mode: Risk Forecast                                                 */
/* ================================================================== */

function ForecastPane() {
  const t = useChartTokens();
  const [baseline, setBaseline] = useState(46);
  const [volatility, setVolatility] = useState(18);
  const data = useMemo(() => buildHazardForecast(baseline, volatility), [baseline, volatility]);

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
      <Panel title="Corridor Hazard Forecast" className="xl:col-span-8">
        <div className="mb-2 flex flex-wrap items-center gap-3">
          <LegendDot color={t.role.info} label="Observed (past 24h)" />
          <LegendDot color={t.role.prediction} label="Central projection" dashed />
          <LegendDot color={t.role.prediction} label="80% confidence band" band />
          <span className="ml-auto font-mono text-[10px] uppercase tracking-wider text-mute">
            Uncertainty widens with the window
          </span>
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data} margin={{ top: 8, right: 12, bottom: 4, left: -18 }}>
              <defs>
                <linearGradient id="fcBand" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%"   stopColor={t.role.prediction} stopOpacity={0.35} />
                  <stop offset="100%" stopColor={t.role.prediction} stopOpacity={0.05} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="hour"
                tick={{ fill: t.haze, fontSize: 10, fontFamily: 'IBM Plex Mono' }}
                axisLine={{ stroke: t.grid }}
                tickLine={false}
                tickFormatter={(h) => (h <= 0 ? `${h}h` : `+${h}h`)}
              />
              <YAxis
                width={40}
                domain={[0, 100]}
                tick={{ fill: t.haze, fontSize: 10, fontFamily: 'IBM Plex Mono' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                contentStyle={tooltipStyle()}
                labelFormatter={(h) => (Number(h) <= 0 ? `T${h}h · observed` : `T+${h}h · projected`)}
                formatter={(v: number, name) => [`${v}`, name]}
              />
              <ReferenceLine x={0} stroke={t.gridHi} strokeDasharray="2 3" label={{ value: 'Now', fill: t.haze, fontSize: 10, position: 'insideTopRight' }} />
              <Area type="monotone" dataKey="high" stroke="transparent" fill="url(#fcBand)" isAnimationActive={false} />
              <Area type="monotone" dataKey="low"  stroke="transparent" fill={t.bg} fillOpacity={1} isAnimationActive={false} />
              <Line type="monotone" dataKey="observed" stroke={t.role.info} strokeWidth={1.6} dot={false} isAnimationActive={false} />
              <Line type="monotone" dataKey="central"  stroke={t.role.prediction} strokeWidth={1.6} strokeDasharray="4 3" dot={false} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </Panel>

      <div className="xl:col-span-4 space-y-4">
        <Panel title="Assumptions">
          <SliderRow label="Baseline hazard" value={baseline} onChange={setBaseline} min={20} max={90} suffix=" / 100" />
          <SliderRow label="Volatility" value={volatility} onChange={setVolatility} min={4} max={40} suffix=" pts" />
          <p className="mt-3 border-t border-hairline/60 pt-3 font-mono text-[10px] uppercase tracking-wider text-mute">
            Adjust to explore what-if trajectories · projection re-derives instantly
          </p>
        </Panel>

        <Panel title="Interpretation">
          <ul className="space-y-2 text-2xs text-ink">
            <li>· Central line is the modal projection; band shows 80% credible interval.</li>
            <li>· Band widens because signals decay in predictive power beyond ~72h.</li>
            <li>· Cross the crisis threshold (score &lt; 40) and Foresight escalates to the Executive queue.</li>
          </ul>
        </Panel>
      </div>
    </div>
  );
}

/* ================================================================== */
/* Mode: Decision Impact                                               */
/* ================================================================== */

function ImpactPane() {
  const [id, setId] = useState(DIRECTIVE_IMPACTS[0].id);
  const preset = DIRECTIVE_IMPACTS.find((d) => d.id === id)!;

  return (
    <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
      <div className="xl:col-span-3">
        <Panel title="Directives" bodyClassName="p-0">
          <ul aria-label="Directive presets">
            {DIRECTIVE_IMPACTS.map((d) => (
              <li key={d.id}>
                <button
                  type="button"
                  aria-pressed={id === d.id}
                  onClick={() => setId(d.id)}
                  className={cn(
                    'block w-full border-b border-hairline/60 px-4 py-3 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-signal',
                    id === d.id ? 'bg-signal/[0.06]' : 'hover:bg-surface',
                  )}
                >
                  <p className="font-mono text-[10px] uppercase tracking-wider text-mute">{d.region}</p>
                  <p className="mt-1 text-2xs leading-snug text-ink">{d.title}</p>
                </button>
              </li>
            ))}
          </ul>
        </Panel>
      </div>

      <div className="xl:col-span-9">
        <Panel title="Projected Impact" accent>
          <p className="text-sm text-ink">{preset.title}</p>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-mute">
            Region: {preset.region} · projection window T+0 → T+48h · simulated
          </p>

          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
            {preset.effects.map((e) => {
              const delta = e.after - e.before;
              const better = e.invert ? delta < 0 : delta > 0;
              const tone = better ? cssColor('--c-tier-optimal') : cssColor('--c-tier-crisis');
              const pctBefore = normalizePct(e.before, preset.effects);
              const pctAfter  = normalizePct(e.after,  preset.effects);
              return (
                <div key={e.label} className="rounded-sm border border-hairline bg-surface/60 p-3">
                  <div className="flex items-baseline justify-between">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-mute">{e.label}</p>
                    <span className="font-mono text-[10px] tabular-nums" style={{ color: tone }}>
                      {delta > 0 ? '+' : ''}{Math.round(delta * 10) / 10}{e.unit ?? ''}
                    </span>
                  </div>
                  <div className="mt-2 flex items-baseline gap-2 font-mono text-sm tabular-nums text-ink">
                    <span className="text-mute">{e.before}{e.unit ?? ''}</span>
                    <ArrowRight />
                    <span style={{ color: tone }}>{e.after}{e.unit ?? ''}</span>
                  </div>
                  <div className="relative mt-2 h-1.5 overflow-hidden rounded-full bg-rule/50">
                    <div className="absolute inset-y-0 left-0 rounded-full bg-mute/60" style={{ width: `${pctBefore}%` }} />
                    <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${pctAfter}%`, background: tone, opacity: 0.85 }} />
                  </div>
                </div>
              );
            })}
          </div>
        </Panel>
      </div>
    </div>
  );
}

/* ================================================================== */
/* Mode: Multi-incident                                                */
/* ================================================================== */

function IncidentPane() {
  const t = useChartTokens();
  return (
    <Panel title="Threat Progression" ribbon={{ feed: 'LIVE', updatedAt: new Date().toISOString() }}>
      <ul className="divide-y divide-hairline/60">
        {INCIDENT_SNAPSHOTS.map((s) => {
          const tone =
            s.impactScore >= 75 ? cssColor('--c-tier-crisis')
            : s.impactScore >= 45 ? cssColor('--c-tier-friction')
            : cssColor('--c-tier-optimal');
          const arrow =
            s.progression === 'escalating' ? '↑'
            : s.progression === 'de-escalating' ? '↓'
            : '→';
          return (
            <li key={s.id} className="grid grid-cols-12 items-center gap-3 py-3">
              <div className="col-span-12 md:col-span-4">
                <p className="text-2xs text-ink">{s.incident}</p>
                <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-mute">
                  {s.corridor} · window {s.window}
                </p>
              </div>
              <div className="col-span-6 md:col-span-2">
                <p className="font-mono text-[10px] uppercase tracking-wider text-mute">Progression</p>
                <p className="mt-0.5 font-mono text-2xs text-ink">
                  <span className="mr-1" style={{ color: tone }}>{arrow}</span>
                  {s.progression}
                </p>
              </div>
              <div className="col-span-6 md:col-span-3">
                <p className="font-mono text-[10px] uppercase tracking-wider text-mute">Confidence evolution</p>
                <Sparkline series={s.confidenceHistory} color={t.role.prediction} />
              </div>
              <div className="col-span-12 md:col-span-3">
                <div className="flex items-center justify-between">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-mute">Impact severity</p>
                  <span className="font-mono text-2xs tabular-nums" style={{ color: tone }}>{s.impactScore}</span>
                </div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-rule/50">
                  <div className="h-full rounded-full" style={{ width: `${s.impactScore}%`, background: tone }} />
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

/* ================================================================== */
/* Small shared bits                                                   */
/* ================================================================== */

function ConfidenceMeter({ value }: { value: number }) {
  return (
    <span className="flex items-center gap-2 rounded-sm border border-hairline bg-surface/60 px-2 py-1">
      <span className="font-mono text-[10px] uppercase tracking-wider text-mute">Confidence</span>
      <span className="font-mono text-2xs tabular-nums text-ink">{value}%</span>
      <span aria-hidden className="h-1 w-16 overflow-hidden rounded-full bg-rule/60">
        <span className="block h-full bg-signal" style={{ width: `${value}%` }} />
      </span>
    </span>
  );
}

function DeltaGlyph({ d }: { d: 'up' | 'down' | 'flat' }) {
  const color =
    d === 'up' ? cssColor('--c-tier-friction')
    : d === 'down' ? cssColor('--c-tier-optimal')
    : cssColor('--c-haze');
  const g = d === 'up' ? '▲' : d === 'down' ? '▼' : '·';
  return <span className="font-mono text-[10px]" style={{ color }} aria-hidden>{g}</span>;
}

function BulletList({ items, tone }: { items: string[]; tone: 'risk' | 'opportunity' }) {
  const c = tone === 'risk' ? cssColor('--c-tier-crisis') : cssColor('--c-tier-optimal');
  return (
    <ul className="space-y-2">
      {items.map((x, i) => (
        <li key={i} className="flex gap-2.5 text-2xs leading-relaxed text-ink">
          <span aria-hidden className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: c }} />
          <span>{x}</span>
        </li>
      ))}
    </ul>
  );
}

function LegendDot({ color, label, dashed, band }: { color: string; label: string; dashed?: boolean; band?: boolean }) {
  return (
    <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-mute">
      {band ? (
        <span className="inline-block h-2 w-6 rounded-sm" style={{ background: color, opacity: 0.35 }} />
      ) : (
        <span
          className="inline-block h-[2px] w-6"
          style={{ background: color, borderTop: dashed ? `2px dashed ${color}` : undefined, backgroundImage: dashed ? 'none' : undefined }}
        />
      )}
      {label}
    </span>
  );
}

function SliderRow({
  label, value, onChange, min, max, suffix,
}: { label: string; value: number; onChange: (n: number) => void; min: number; max: number; suffix?: string }) {
  return (
    <label className="mb-3 block last:mb-0">
      <span className="flex items-baseline justify-between">
        <span className="font-mono text-[10px] uppercase tracking-wider text-mute">{label}</span>
        <span className="font-mono text-2xs tabular-nums text-ink">{value}{suffix ?? ''}</span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="mt-2 w-full accent-[color:var(--c-beacon)]"
        aria-label={label}
      />
    </label>
  );
}

function Sparkline({ series, color }: { series: number[]; color: string }) {
  const max = Math.max(...series, 1);
  const min = Math.min(...series, 0);
  const range = Math.max(1, max - min);
  const pts = series
    .map((v, i) => `${(i / (series.length - 1)) * 100},${100 - ((v - min) / range) * 100}`)
    .join(' ');
  return (
    <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="mt-1 h-8 w-full" aria-hidden>
      <polyline points={pts} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}

function ArrowRight() {
  return <span aria-hidden className="font-mono text-[10px] text-mute">→</span>;
}

function clampPct(v: number, a: number, b: number) {
  const max = Math.max(a, b, 1);
  return Math.max(0, Math.min(100, (v / max) * 100));
}

function normalizePct(v: number, list: { before: number; after: number }[]) {
  const max = Math.max(...list.flatMap((x) => [x.before, x.after]), 1);
  return Math.max(0, Math.min(100, (v / max) * 100));
}

/* ================================================================== */
/* Mode: Black Swan — compound low-probability high-impact scenarios   */
/* ================================================================== */

function BlackSwanPane() {
  const [scenarios, setScenarios] = useState<
    { id: string; title: string; year: number; corridor: string; outcome: string; similarity: number }[]
  >([]);
  const [loading, setLoading] = useState(false);
  const [generated, setGenerated] = useState(false);

  const generate = useCallback(async () => {
    setLoading(true);
    try {
      const { getApiClient } = await import('@/api/apiClient');
      const api = getApiClient();
      const result = await api.getBlackSwanScenarios();
      setScenarios(result);
      setGenerated(true);
    } finally {
      setLoading(false);
    }
  }, []);

  return (
    <div className="space-y-4">
      <Panel
        title="Black Swan — Compound Risk Scenarios"
        ribbon={{ feed: 'LIVE', updatedAt: new Date().toISOString() }}
      >
        <p className="mb-4 text-xs text-mute leading-relaxed">
          Proposes 2–3 <strong className="text-ink">low-probability, high-impact</strong> combinations
          of otherwise-unrelated risk factors compounding simultaneously. Each scenario
          estimates compound probability and worst-case SPR impact using live corridor
          state, vessel deviations, and current risk scores.
        </p>

        <button
          type="button"
          onClick={generate}
          disabled={loading}
          className={cn(
            'mb-6 rounded-sm px-4 py-2 font-mono text-xs uppercase tracking-wider transition-all',
            'border border-signal/30 text-signal hover:bg-signal/10 hover:border-signal/50',
            'focus:outline-none focus-visible:ring-2 focus-visible:ring-signal',
            'disabled:opacity-50 disabled:cursor-wait',
          )}
        >
          {loading ? '⟳ Generating…' : generated ? '↻ Regenerate Black Swans' : '⚡ Generate Compound Scenarios'}
        </button>

        {scenarios.length === 0 && !loading && (
          <div className="rounded-sm border border-hairline bg-abyss/30 py-10 text-center">
            <p className="font-mono text-xs text-mute">
              No scenarios generated yet. Click the button above to run the Black Swan analysis.
            </p>
          </div>
        )}

        {scenarios.map((s) => (
          <div
            key={s.id}
            className="mb-4 rounded-sm border border-hairline bg-surface/50 p-4 transition-colors hover:bg-surface/80"
          >
            <div className="mb-2 flex items-center justify-between gap-4">
              <h3 className="text-sm font-medium text-ink leading-snug">{s.title}</h3>
              <span
                className={cn(
                  'shrink-0 rounded-full px-2 py-0.5 font-mono text-[10px] font-bold tracking-wider',
                  s.similarity < 0.02
                    ? 'bg-red-500/20 text-red-400'
                    : s.similarity < 0.04
                      ? 'bg-amber-500/20 text-amber-400'
                      : 'bg-yellow-500/20 text-yellow-400',
                )}
              >
                {(s.similarity * 100).toFixed(1)}% probability
              </span>
            </div>
            <p className="mb-2 font-mono text-[10px] text-mute uppercase tracking-wider">
              {s.corridor} · {s.year}
            </p>
            <p className="text-xs text-mute/90 leading-relaxed">{s.outcome}</p>
          </div>
        ))}
      </Panel>
    </div>
  );
}
