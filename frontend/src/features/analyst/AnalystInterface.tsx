import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Page, PageHeader } from '@/components/layout/PageHeader';
import { Panel } from '@/components/ui/Panel';
import { DataState } from '@/components/ui/states';
import { Segmented } from '@/components/ui/Segmented';
import { Button } from '@/components/ui/Button';
import { SkeletonLines } from '@/components/ui/Skeleton';
import { useCorridorRisks, useDelays, useIncidents, usePrices } from '@/hooks/queries';
import { CORRIDORS } from '@/mocks/data/corridors';
import {
  FacilityRadar,
  IncidentCalendar,
  SupplyFlowSankey,
  TopRiskFacilities,
} from './charts/AnalyticsCharts';
import { downloadCsv } from '@/lib/downloads';
import { fmtDate } from '@/lib/format';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { useChartTokens, tooltipStyle } from '@/lib/chartTokens';
import { cn } from '@/lib/cn';
import type { PricePoint, Vessel } from '@/types';

/* ================================================================== *
 * Analyst Interface — National Supply-Chain Intelligence Workspace.
 *
 * Layout (desktop-first, 1920 → 1280 comfortable):
 *
 *   ┌─────────────────── SITREP KPI STRIP (5 tiles) ─────────────────┐
 *   ├── Range · Filters · Export ───────────────────────────────────┤
 *   ├──────────── Pricing (span 8) ─┬── Command Insights (span 4) ──┤
 *   ├──────────── Delays   (span 8) ┤                               │
 *   ├──── Ranked ┬ Radar ┬ Calendar ┬ Flow  (multi-dimensional) ────┤
 *   └───────────────────────────────────────────────────────────────┘
 * ================================================================== */

const RANGES = [
  { value: '30d', label: '30D' },
  { value: '60d', label: '60D' },
  { value: '90d', label: '90D' },
] as const;
type Range = (typeof RANGES)[number]['value'];

const VESSEL_CLASSES: Array<Vessel['vesselClass'] | 'all'> = [
  'all', 'VLCC', 'Suezmax', 'Aframax', 'Panamax', 'LNG',
];

export function AnalystInterface() {
  const [range, setRange] = useState<Range>('90d');
  const [corridor, setCorridor] = useState('all');
  const [vclass, setVclass] = useState<Vessel['vesselClass'] | 'all'>('all');

  const prices = usePrices();
  const delays = useDelays();
  const corridorRisks = useCorridorRisks();
  const incidents = useIncidents();

  const rangeDays = range === '30d' ? 30 : range === '60d' ? 60 : 90;

  const priceData = useMemo(
    () =>
      (prices.data ?? []).slice(-rangeDays).map((p) => ({
        t: p.t.slice(0, 10),
        Brent: p.brent,
        WTI: p.wti,
        Dubai: p.dubai,
      })),
    [prices.data, rangeDays],
  );

  const filteredDelays = useMemo(() => {
    const rows = (delays.data ?? []).filter(
      (d) =>
        (corridor === 'all' || d.corridorId === corridor) &&
        (vclass === 'all' || d.vesselClass === vclass),
    );
    const byDate = new Map<string, { date: string; delay: number; transits: number; n: number }>();
    rows.forEach((d) => {
      const e = byDate.get(d.date) ?? { date: d.date, delay: 0, transits: 0, n: 0 };
      e.delay += d.avgDelayHours;
      e.transits += d.transits;
      e.n += 1;
      byDate.set(d.date, e);
    });
    return Array.from(byDate.values())
      .map((e) => ({
        date: e.date,
        avgDelayHours: Math.round((e.delay / e.n) * 10) / 10,
        transits: e.transits,
      }))
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-rangeDays);
  }, [delays.data, corridor, vclass, rangeDays]);

  const kpis = useKpis({
    prices: prices.data,
    delays: filteredDelays,
    corridorRisks: corridorRisks.data,
    incidents: incidents.data?.length,
  });

  const insights = useInsights({
    prices: prices.data,
    delays: filteredDelays,
    corridorRisks: corridorRisks.data,
  });

  const activeFilters =
    (corridor !== 'all' ? 1 : 0) + (vclass !== 'all' ? 1 : 0);

  return (
    <Page>
      <PageHeader eyebrow="Supply Chain Intelligence Unit" title="National Analytics Workspace">
        <span className="hidden font-mono text-2xs uppercase tracking-ribbon text-mute lg:inline">
          Window · {range.toUpperCase()}
        </span>
        <Segmented options={RANGES} value={range} onChange={setRange} ariaLabel="Date range" />
      </PageHeader>

      {/* ───── Row 1: Situation-report KPI strip ───── */}
      <KpiStrip tiles={kpis} loading={prices.isLoading || delays.isLoading} />

      {/* ───── Row 2: Filter bar ───── */}
      <div className="mt-4 flex flex-wrap items-center gap-3 rounded-sm border border-hairline bg-surface/60 px-3 py-2">
        <span className="eyebrow text-mute">Filters</span>
        <FilterSelect
          label="Corridor"
          value={corridor}
          onChange={setCorridor}
          options={[{ value: 'all', label: 'All corridors' }, ...CORRIDORS.map((c) => ({ value: c.id, label: c.name }))]}
        />
        <FilterSelect
          label="Vessel class"
          value={vclass}
          onChange={(v) => setVclass(v as Vessel['vesselClass'] | 'all')}
          options={VESSEL_CLASSES.map((c) => ({ value: c, label: c === 'all' ? 'All classes' : c }))}
        />
        {activeFilters > 0 && (
          <button
            onClick={() => {
              setCorridor('all');
              setVclass('all');
            }}
            className="ml-auto font-mono text-2xs uppercase tracking-wider text-mute underline decoration-dotted underline-offset-4 hover:text-signal"
          >
            Clear ({activeFilters})
          </button>
        )}
      </div>

      {/* ───── Row 3: Primary intelligence grid ───── */}
      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className="xl:col-span-8 space-y-4">
          <Panel
            title="Crude Pricing Indices — USD/bbl"
            ribbon={{
              feed: 'LIVE',
              updatedAt: prices.dataUpdatedAt ? new Date(prices.dataUpdatedAt).toISOString() : undefined,
            }}
            action={
              <Button
                size="sm"
                variant="outline"
                onClick={() => downloadCsv(`prices-${range}.csv`, priceData)}
                disabled={priceData.length === 0}
              >
                ↓ CSV
              </Button>
            }
          >
            <DataState
              isLoading={prices.isLoading}
              isError={prices.isError}
              data={priceData}
              onRetry={() => prices.refetch()}
              isEmpty={(d) => d.length === 0}
              loading={<SkeletonLines rows={5} />}
            >
              {(data) => <PriceChart data={data} />}
            </DataState>
          </Panel>

          <Panel
            title="Corridor Transit Delays — hours"
            ribbon={{
              feed: 'LIVE',
              updatedAt: delays.dataUpdatedAt ? new Date(delays.dataUpdatedAt).toISOString() : undefined,
            }}
            action={
              <Button
                size="sm"
                variant="outline"
                onClick={() =>
                  downloadCsv(
                    `transit-delays-${corridor}-${vclass}-${range}.csv`,
                    filteredDelays.map((d) => ({
                      date: d.date,
                      corridor,
                      vessel_class: vclass,
                      avg_delay_hours: d.avgDelayHours,
                      transits: d.transits,
                    })),
                  )
                }
                disabled={filteredDelays.length === 0}
              >
                ↓ CSV
              </Button>
            }
          >
            <DataState
              isLoading={delays.isLoading}
              isError={delays.isError}
              data={filteredDelays}
              onRetry={() => delays.refetch()}
              isEmpty={(d) => d.length === 0}
              loading={<SkeletonLines rows={5} />}
              empty={<DelayEmpty />}
            >
              {(data) => <DelayChart data={data} />}
            </DataState>
          </Panel>
        </div>

        {/* Command Insights: prioritised anomalies & recommendations. */}
        <div className="xl:col-span-4">
          <CommandInsights insights={insights} loading={prices.isLoading || delays.isLoading} />
        </div>
      </div>

      {/* ───── Row 4: Multi-dimensional network intelligence ───── */}
      <div className="mt-8">
        <p className="eyebrow text-signal">Multi-dimensional analytics</p>
        <h2 className="mt-1 font-display text-lg font-bold text-ink">Network Intelligence</h2>
        <p className="mt-1 max-w-2xl font-mono text-2xs text-mute">
          Each visualisation answers a different operational question: which facilities are most exposed,
          how the top plants compare across metrics, when incidents cluster, and how throughput moves from
          source to grid.
        </p>
      </div>
      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-2">
        <TopRiskFacilities />
        <FacilityRadar />
        <IncidentCalendar />
        <SupplyFlowSankey />
      </div>

      <DelayTable rows={filteredDelays} />
    </Page>
  );
}

/* ================================================================== *
 * KPI STRIP
 * ================================================================== */

interface KpiTile {
  label: string;
  value: string;
  unit?: string;
  delta?: { pct: number; direction: 'up' | 'down'; good: 'up' | 'down' };
  spark?: number[];
  status: 'optimal' | 'friction' | 'disruption' | 'crisis' | 'neutral';
  caption: string;
}

function useKpis({
  prices,
  delays,
  corridorRisks,
  incidents,
}: {
  prices?: PricePoint[];
  delays: Array<{ avgDelayHours: number; transits: number }>;
  corridorRisks?: Array<{ hazardScore: number; vesselsAffected: number }>;
  incidents?: number;
}): KpiTile[] {
  return useMemo(() => {
    // Brent trend
    const brent = prices ?? [];
    const brentNow = brent.at(-1)?.brent;
    const brentPrev = brent.at(-8)?.brent;
    const brentDelta =
      brentNow && brentPrev ? ((brentNow - brentPrev) / brentPrev) * 100 : 0;
    const brentSpark = brent.slice(-14).map((p) => p.brent);

    // Delay averages
    const avgDelay =
      delays.length > 0
        ? delays.reduce((a, d) => a + d.avgDelayHours, 0) / delays.length
        : 0;
    const recentDelay =
      delays.slice(-7).reduce((a, d) => a + d.avgDelayHours, 0) / Math.max(1, Math.min(7, delays.length));
    const priorDelay =
      delays.slice(-14, -7).reduce((a, d) => a + d.avgDelayHours, 0) / Math.max(1, delays.slice(-14, -7).length);
    const delayDelta = priorDelay > 0 ? ((recentDelay - priorDelay) / priorDelay) * 100 : 0;
    const delaySpark = delays.slice(-14).map((d) => d.avgDelayHours);

    const transits = delays.slice(-7).reduce((a, d) => a + d.transits, 0);

    // Corridor hazard
    const hazard =
      corridorRisks && corridorRisks.length > 0
        ? Math.round(
            corridorRisks.reduce((a, c) => a + c.hazardScore, 0) / corridorRisks.length,
          )
        : 0;
    const affected =
      corridorRisks?.reduce((a, c) => a + c.vesselsAffected, 0) ?? 0;

    const hazardStatus: KpiTile['status'] =
      hazard >= 70 ? 'crisis' : hazard >= 50 ? 'disruption' : hazard >= 30 ? 'friction' : 'optimal';

    return [
      {
        label: 'Brent · spot',
        value: brentNow ? brentNow.toFixed(2) : '—',
        unit: 'USD/bbl',
        delta: brentNow
          ? {
              pct: Math.abs(brentDelta),
              direction: brentDelta >= 0 ? 'up' : 'down',
              good: 'down', // rising price is worse for importer economics
            }
          : undefined,
        spark: brentSpark,
        status: Math.abs(brentDelta) > 4 ? 'friction' : 'optimal',
        caption: 'vs. 7 days prior',
      },
      {
        label: 'Corridor hazard',
        value: `${hazard}`,
        unit: '/100',
        status: hazardStatus,
        caption: `${affected} vessels in scope`,
      },
      {
        label: 'Transit delay',
        value: avgDelay > 0 ? avgDelay.toFixed(1) : '—',
        unit: 'h avg',
        delta: recentDelay
          ? {
              pct: Math.abs(delayDelta),
              direction: delayDelta >= 0 ? 'up' : 'down',
              good: 'down',
            }
          : undefined,
        spark: delaySpark,
        status:
          recentDelay > 24 ? 'disruption' : recentDelay > 12 ? 'friction' : 'optimal',
        caption: 'rolling 7 · vs prior 7',
      },
      {
        label: 'Transits · 7d',
        value: `${transits}`,
        status: 'neutral',
        caption: 'across active corridors',
      },
      {
        label: 'Incidents logged',
        value: `${incidents ?? 0}`,
        status: (incidents ?? 0) > 20 ? 'disruption' : 'neutral',
        caption: 'operational log · 24h',
      },
    ];
  }, [prices, delays, corridorRisks, incidents]);
}

function KpiStrip({ tiles, loading }: { tiles: KpiTile[]; loading: boolean }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
      {tiles.map((k) => (
        <KpiCard key={k.label} tile={k} loading={loading} />
      ))}
    </div>
  );
}

function KpiCard({ tile, loading }: { tile: KpiTile; loading: boolean }) {
  const statusColor: Record<KpiTile['status'], string> = {
    optimal: 'bg-tier-optimal',
    friction: 'bg-tier-friction',
    disruption: 'bg-tier-disruption',
    crisis: 'bg-tier-crisis',
    neutral: 'bg-mute/60',
  };
  const deltaGood =
    tile.delta && tile.delta.direction === tile.delta.good;
  const deltaColor = tile.delta
    ? deltaGood
      ? 'text-tier-optimal'
      : 'text-tier-disruption'
    : 'text-mute';

  return (
    <div className="group relative overflow-hidden rounded-sm border border-hairline bg-surface/80 p-3 shadow-e1 backdrop-blur-sm transition-colors hover:border-mute/60">
      <span
        className={cn('absolute left-0 top-0 h-full w-[3px]', statusColor[tile.status])}
        aria-hidden
      />
      <div className="flex items-start justify-between gap-2">
        <p className="eyebrow text-mute">{tile.label}</p>
        {tile.delta && (
          <span className={cn('font-mono text-[10px] uppercase tracking-wider', deltaColor)}>
            {tile.delta.direction === 'up' ? '▲' : '▼'} {tile.delta.pct.toFixed(1)}%
          </span>
        )}
      </div>
      <div className="mt-1 flex items-baseline gap-1.5">
        <span className="font-display text-2xl font-bold text-ink tabular-nums">
          {loading ? '…' : tile.value}
        </span>
        {tile.unit && (
          <span className="font-mono text-2xs uppercase tracking-wider text-mute">{tile.unit}</span>
        )}
      </div>
      <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-mute">
        {tile.caption}
      </p>
      {tile.spark && tile.spark.length > 3 && (
        <Sparkline values={tile.spark} className="mt-2 h-6 w-full" />
      )}
    </div>
  );
}

function Sparkline({ values, className }: { values: number[]; className?: string }) {
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const points = values
    .map((v, i) => {
      const x = (i / (values.length - 1)) * 100;
      const y = 100 - ((v - min) / span) * 100;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className={className} aria-hidden>
      <polyline
        points={points}
        fill="none"
        stroke="rgb(var(--c-signal))"
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

/* ================================================================== *
 * COMMAND INSIGHTS PANEL
 * ================================================================== */

interface Insight {
  severity: 'watch' | 'alert' | 'stable';
  title: string;
  detail: string;
  recommendation?: string;
}

function useInsights({
  prices,
  delays,
  corridorRisks,
}: {
  prices?: PricePoint[];
  delays: Array<{ date: string; avgDelayHours: number }>;
  corridorRisks?: Array<{ name: string; hazardScore: number; vesselsAffected: number }>;
}): Insight[] {
  return useMemo(() => {
    const out: Insight[] = [];

    // Price move
    if (prices && prices.length > 8) {
      const now = prices.at(-1)!.brent;
      const prev = prices.at(-8)!.brent;
      const pct = ((now - prev) / prev) * 100;
      if (Math.abs(pct) > 2.5) {
        out.push({
          severity: pct > 0 ? 'alert' : 'watch',
          title: `Brent ${pct > 0 ? 'rally' : 'pullback'} · ${Math.abs(pct).toFixed(1)}%`,
          detail: `Spot moved ${pct > 0 ? '+' : ''}${pct.toFixed(1)}% over 7 sessions (${prev.toFixed(2)} → ${now.toFixed(2)}).`,
          recommendation:
            pct > 0
              ? 'Review hedging cover and SPR draw sequencing.'
              : 'Opportunity window for opportunistic term contracts.',
        });
      }
    }

    // Corridor hazard hot spots
    (corridorRisks ?? [])
      .filter((c) => c.hazardScore >= 55)
      .sort((a, b) => b.hazardScore - a.hazardScore)
      .slice(0, 2)
      .forEach((c) => {
        out.push({
          severity: c.hazardScore >= 70 ? 'alert' : 'watch',
          title: `${c.name} — hazard ${c.hazardScore}/100`,
          detail: `${c.vesselsAffected} vessels in the exposure envelope.`,
          recommendation: 'Convene routing cell; prepare secondary corridor options.',
        });
      });

    // Delay trend
    if (delays.length >= 14) {
      const recent = delays.slice(-7).reduce((a, d) => a + d.avgDelayHours, 0) / 7;
      const prior = delays.slice(-14, -7).reduce((a, d) => a + d.avgDelayHours, 0) / 7;
      const diff = recent - prior;
      if (Math.abs(diff) > 3) {
        out.push({
          severity: diff > 0 ? 'watch' : 'stable',
          title: `Transit delays ${diff > 0 ? 'up' : 'down'} ${Math.abs(diff).toFixed(1)}h`,
          detail: `Rolling 7-day average ${recent.toFixed(1)}h vs prior 7 ${prior.toFixed(1)}h.`,
          recommendation:
            diff > 0
              ? 'Flag berthing and pilotage capacity to receiving refineries.'
              : 'Sustain current dispatch cadence; log the improvement pattern.',
        });
      }
    }

    if (out.length === 0) {
      out.push({
        severity: 'stable',
        title: 'Network operating within nominal bands',
        detail: 'No pricing shocks, corridor escalations or delay drift observed in window.',
      });
    }
    return out;
  }, [prices, delays, corridorRisks]);
}

function CommandInsights({ insights, loading }: { insights: Insight[]; loading: boolean }) {
  return (
    <Panel title="Command Insights" ribbon={{ feed: 'LIVE', extra: [`${insights.length} SIGNAL${insights.length === 1 ? '' : 'S'}`] }}>
      {loading ? (
        <SkeletonLines rows={4} />
      ) : (
        <ol className="space-y-3">
          {insights.map((i, idx) => (
            <InsightRow key={idx} idx={idx + 1} insight={i} />
          ))}
        </ol>
      )}
    </Panel>
  );
}

function InsightRow({ idx, insight }: { idx: number; insight: Insight }) {
  const tone: Record<Insight['severity'], { bar: string; label: string; text: string }> = {
    alert: { bar: 'bg-tier-crisis', label: 'ALERT', text: 'text-tier-crisis' },
    watch: { bar: 'bg-tier-friction', label: 'WATCH', text: 'text-tier-friction' },
    stable: { bar: 'bg-tier-optimal', label: 'STABLE', text: 'text-tier-optimal' },
  };
  const t = tone[insight.severity];
  return (
    <li className="relative rounded-sm border border-hairline bg-void/40 p-3 pl-4">
      <span className={cn('absolute left-0 top-0 h-full w-[3px]', t.bar)} aria-hidden />
      <div className="flex items-center justify-between gap-2">
        <span className={cn('font-mono text-[10px] uppercase tracking-ribbon', t.text)}>
          {String(idx).padStart(2, '0')} · {t.label}
        </span>
      </div>
      <p className="mt-1 font-display text-sm font-semibold text-ink">{insight.title}</p>
      <p className="mt-1 text-2xs leading-relaxed text-haze">{insight.detail}</p>
      {insight.recommendation && (
        <p className="mt-2 border-l border-signal/40 pl-2 font-mono text-[10px] uppercase tracking-wider text-signal">
          → {insight.recommendation}
        </p>
      )}
    </li>
  );
}

/* ================================================================== *
 * CHARTS
 * ================================================================== */

function PriceChart({ data }: { data: Array<{ t: string; Brent: number; WTI: number; Dubai: number }> }) {
  const t = useChartTokens();
  const chartAxis = { fill: t.haze, fontSize: 10, fontFamily: 'IBM Plex Mono' };
  return (
    <div className="h-72">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -14 }}>
          <CartesianGrid stroke={t.grid} strokeDasharray="2 4" vertical={false} />
          <XAxis
            dataKey="t"
            tick={chartAxis}
            tickFormatter={(v) => fmtDate(v).slice(0, 6)}
            minTickGap={40}
            axisLine={{ stroke: t.grid }}
            tickLine={false}
          />
          <YAxis
            tick={chartAxis}
            domain={['dataMin - 3', 'dataMax + 3']}
            width={40}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip contentStyle={tooltipStyle()} />
          <Legend
            wrapperStyle={{
              fontFamily: 'IBM Plex Mono',
              fontSize: 10,
              textTransform: 'uppercase',
              letterSpacing: '0.1em',
            }}
          />
          <Line type="monotone" dataKey="Brent" stroke={t.categorical[0]} dot={false} strokeWidth={1.5} />
          <Line type="monotone" dataKey="WTI" stroke={t.categorical[1]} dot={false} strokeWidth={1.5} />
          <Line type="monotone" dataKey="Dubai" stroke={t.categorical[2]} dot={false} strokeWidth={1.5} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

function DelayChart({ data }: { data: Array<{ date: string; avgDelayHours: number }> }) {
  const reduced = useReducedMotion();
  const t = useChartTokens();
  const chartAxis = { fill: t.haze, fontSize: 10, fontFamily: 'IBM Plex Mono' };
  return (
    <div className="h-64">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -14 }}>
          <defs>
            <linearGradient id="delayFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={t.role.logistics} stopOpacity={0.5} />
              <stop offset="100%" stopColor={t.role.logistics} stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke={t.grid} strokeDasharray="2 4" vertical={false} />
          <XAxis
            dataKey="date"
            tick={chartAxis}
            tickFormatter={(v) => fmtDate(v).slice(0, 6)}
            minTickGap={40}
            axisLine={{ stroke: t.grid }}
            tickLine={false}
          />
          <YAxis
            tick={chartAxis}
            width={40}
            axisLine={false}
            tickLine={false}
            unit="h"
            domain={[0, 'dataMax + 4']}
            allowDecimals={false}
            tickCount={5}
          />
          <Tooltip contentStyle={tooltipStyle()} formatter={(v: number) => [`${v}h`, 'avg delay']} />
          <Area
            type="monotone"
            dataKey="avgDelayHours"
            stroke={t.role.logistics}
            strokeWidth={1.5}
            fill="url(#delayFill)"
            isAnimationActive={!reduced}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

function DelayEmpty() {
  return (
    <div className="flex h-64 items-center justify-center rounded-sm border border-dashed border-hairline">
      <div className="text-center">
        <p className="font-mono text-2xs uppercase tracking-ribbon text-mute">
          No transits match the current filters
        </p>
        <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-mute/70">
          Widen the corridor or vessel-class selection
        </p>
      </div>
    </div>
  );
}

function DelayTable({ rows }: { rows: Array<{ date: string; avgDelayHours: number; transits: number }> }) {
  const recent = [...rows].reverse().slice(0, 8);
  if (recent.length === 0) return null;
  return (
    <Panel title="Recent Delay Records" className="mt-4">
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-hairline">
              {['Date', 'Avg delay', 'Transits'].map((h) => (
                <th key={h} className="eyebrow pb-2 pr-4 font-normal">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="font-mono text-2xs">
            {recent.map((r) => (
              <tr key={r.date} className="border-b border-hairline/40">
                <td className="py-2 pr-4 text-ink">{fmtDate(r.date)}</td>
                <td className="py-2 pr-4 text-tier-disruption">{r.avgDelayHours}h</td>
                <td className="py-2 pr-4 text-mute">{r.transits}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

/* ================================================================== *
 * FILTER
 * ================================================================== */

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: Array<{ value: string; label: string }>;
}) {
  return (
    <label className="flex items-center gap-2">
      <span className="eyebrow">{label}</span>
      <div className="relative">
        <select
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="appearance-none rounded-sm border border-hairline bg-elevated py-1.5 pl-2.5 pr-8 font-mono text-2xs uppercase tracking-wider text-ink hover:border-mute focus:border-signal focus:outline-none focus:ring-1 focus:ring-signal/40"
        >
          {options.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
        <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 font-mono text-2xs text-mute">▾</span>
      </div>
    </label>
  );
}
