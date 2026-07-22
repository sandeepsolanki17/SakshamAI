import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Page, PageHeader } from '@/components/layout/PageHeader';
import { Panel } from '@/components/ui/Panel';
import { DataState } from '@/components/ui/states';
import { SkeletonLines } from '@/components/ui/Skeleton';
import { Toggle } from '@/components/ui/Toggle';
import { StatTile } from '@/components/ui/StatTile';
import { useHealth, useIncidents, usePipelines } from '@/hooks/queries';
import { getApiClient } from '@/api/apiClient';
import { ROLE_LIST } from '@/auth/roles';
import { fmtTime } from '@/lib/format';
import { cn } from '@/lib/cn';
import { useChartTokens, tooltipStyle } from '@/lib/chartTokens';
import type { IncidentLog, PipelineStatus } from '@/types';

const api = getApiClient();

export function AdminConsole() {
  const health = useHealth();
  const latest = health.data?.at(-1);

  return (
    <Page>
      <PageHeader eyebrow="Platform Operations" title="System Administration Console" />

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Query Latency" value={latest?.queryLatencyMs ?? 0} suffix="ms" />
        <StatTile label="Ingest Rate" value={latest?.ingestRate ?? 0} suffix="ev/s" />
        <StatTile label="Error Rate" value={latest?.errorRate ?? 0} decimals={2} suffix="%" />
        <StatTile label="Active Pipelines" value={4} suffix="/ 4" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <HealthPanel />
        </div>
        <PipelinePanel />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <UserTable />
        <IncidentLogPanel />
      </div>
    </Page>
  );
}

function HealthPanel() {
  const health = useHealth();
  const t = useChartTokens();
  const chartAxis = { fill: t.haze, fontSize: 10, fontFamily: 'IBM Plex Mono' };
  return (
    <Panel
      title="System Health · Query Latency"
      ribbon={{ feed: 'LIVE', updatedAt: health.dataUpdatedAt ? new Date(health.dataUpdatedAt).toISOString() : undefined }}
    >
      <DataState
        isLoading={health.isLoading}
        isError={health.isError}
        data={health.data}
        onRetry={() => health.refetch()}
        loading={<SkeletonLines rows={6} />}
      >
        {(data) => (
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
                <CartesianGrid stroke={t.grid} strokeDasharray="2 4" vertical={false} />
                <XAxis dataKey="t" tick={chartAxis} tickFormatter={(v) => fmtTime(v).slice(0, 5)} minTickGap={50} axisLine={{ stroke: t.grid }} tickLine={false} />
                <YAxis tick={chartAxis} width={44} axisLine={false} tickLine={false} unit="ms" />
                <Tooltip
                  contentStyle={tooltipStyle()}
                  labelFormatter={(v) => fmtTime(v as string)}
                />
                <Line type="monotone" dataKey="queryLatencyMs" name="latency" stroke={t.role.analytics} dot={false} strokeWidth={1.5} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}
      </DataState>
    </Panel>
  );
}

function PipelinePanel() {
  const pipelines = usePipelines();
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: ({ id, enabled }: { id: PipelineStatus['id']; enabled: boolean }) =>
      api.setPipelineEnabled(id, enabled),
    onSuccess: (data) => queryClient.setQueryData(['pipelines'], data),
  });

  return (
    <Panel title="Ingestion Pipelines">
      <DataState
        isLoading={pipelines.isLoading}
        isError={pipelines.isError}
        data={pipelines.data}
        onRetry={() => pipelines.refetch()}
        loading={<SkeletonLines rows={4} />}
      >
        {(data) => (
          <ul className="space-y-2">
            {data.map((p) => (
              <li
                key={p.id}
                className="flex items-center justify-between gap-3 rounded-sm border border-hairline bg-void/40 p-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        'inline-block h-1.5 w-1.5 rounded-full',
                        p.enabled ? 'bg-tier-optimal' : 'bg-mute',
                      )}
                      aria-hidden
                    />
                    <span className="font-display text-sm font-semibold text-ink">{p.label}</span>
                  </div>
                  <p className="mt-0.5 font-mono text-2xs text-mute">
                    {p.enabled ? `${p.throughput} ev/s · polling` : 'paused'}
                  </p>
                </div>
                <Toggle
                  checked={p.enabled}
                  onChange={(enabled) => mutation.mutate({ id: p.id, enabled })}
                  label={`Toggle ${p.label} pipeline`}
                />
              </li>
            ))}
          </ul>
        )}
      </DataState>
    </Panel>
  );
}

function UserTable() {
  return (
    <Panel title="User & Role Management">
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-hairline">
              {['User', 'Org', 'Role', 'Status'].map((h) => (
                <th key={h} className="eyebrow pb-2 pr-4 font-normal">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="text-2xs">
            {ROLE_LIST.map((u) => (
              <tr key={u.role} className="border-b border-hairline/40">
                <td className="py-2.5 pr-4 font-display text-sm text-ink">{u.name}</td>
                <td className="py-2.5 pr-4 text-mute">{u.org}</td>
                <td className="py-2.5 pr-4 font-mono uppercase tracking-wider text-signal">
                  {u.label}
                </td>
                <td className="py-2.5 pr-4">
                  <span className="inline-flex items-center gap-1.5 font-mono uppercase tracking-wider text-tier-optimal">
                    <span className="h-1.5 w-1.5 rounded-full bg-tier-optimal" aria-hidden />
                    active
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

const LEVEL_COLOR: Record<IncidentLog['level'], string> = {
  info: 'text-mute',
  warn: 'text-tier-friction',
  error: 'text-tier-crisis',
};

function IncidentLogPanel() {
  const incidents = useIncidents();
  return (
    <Panel title="Incident Log">
      <DataState
        isLoading={incidents.isLoading}
        isError={incidents.isError}
        data={incidents.data}
        onRetry={() => incidents.refetch()}
        loading={<SkeletonLines rows={5} />}
      >
        {(data) => (
          <ul className="space-y-1.5 font-mono text-2xs">
            {data.map((i) => (
              <li key={i.id} className="flex items-start gap-2 rounded-sm bg-void/40 px-2.5 py-1.5">
                <span className="shrink-0 text-mute/70">{fmtTime(i.at)}</span>
                <span className={cn('shrink-0 uppercase', LEVEL_COLOR[i.level])}>[{i.level}]</span>
                <span className="shrink-0 text-signal">{i.source}</span>
                <span className="text-ink/90">{i.message}</span>
              </li>
            ))}
          </ul>
        )}
      </DataState>
    </Panel>
  );
}
