import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Page, PageHeader } from '@/components/layout/PageHeader';
import { Panel } from '@/components/ui/Panel';
import { StatTile } from '@/components/ui/StatTile';
import { DataState } from '@/components/ui/states';
import { RouteSelector } from '@/features/operator/RouteSelector';
import { RiskGaugePanel } from '@/features/operator/RiskGaugePanel';
import { CorridorHeatmapMini } from '@/features/advisor/CorridorHeatmapMini';
import { useCorridorRisks, useVessels } from '@/hooks/queries';
import { useSelectionStore } from '@/store/selectionStore';
import { seeded } from '@/lib/format';
import { cn } from '@/lib/cn';
import type { Vessel } from '@/types';
import { getApiClient } from '@/api/apiClient';
import { queryClient } from '@/lib/queryClient';

const PORTS: Record<string, string> = {
  hormuz: 'Jamnagar, IN',
  red_sea: 'Vadinar, IN',
  arabian_sea: 'Cochin, IN',
  malacca: 'Paradip, IN',
};

/** Logistics Coordinator — vessel/route/port tracking. */
export function LogisticsDashboard() {
  const routeId = useSelectionStore((s) => s.routeId);
  const vessels = useVessels();
  const risks = useCorridorRisks();

  const deviating = vessels.data?.filter((v) => v.deviation).length ?? 0;
  const tracked = vessels.data?.length ?? 0;
  const atRisk = risks.data?.filter((r) => r.hazardScore < 65).length ?? 0;

  return (
    <Page>
      <PageHeader eyebrow="Supply Chain Operations" title="Logistics Coordination">
        <RouteSelector />
      </PageHeader>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Tracked Vessels" value={tracked} hint="Live AIS Feed" />
        <StatTile label="Deviating Vessels" value={deviating} hint="AIS Anomaly Agent" />
        <StatTile label="Corridors at Risk" value={atRisk} suffix={`/ ${risks.data?.length ?? 0}`} />
        <StatTile label="Avg Transit Time" value={11.4} decimals={1} suffix="d" />
      </div>

      {/* Simulation Sandbox */}
      <div className="mb-4 rounded-sm border border-beacon/30 bg-beacon/5 p-3.5 flex flex-col md:flex-row items-center justify-between gap-4">
        <div>
          <h4 className="font-display text-xs font-semibold text-beacon tracking-wider uppercase flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-beacon animate-pulse" />
            Active "What-If" Simulation Sandbox
          </h4>
          <p className="text-2xs text-mute mt-1">
            Simulate dynamic chokepoint blockades in real-time to analyze alternate routing layouts and fleet safety.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {risks.data?.map((corridor) => {
            const isBlocked = !!(corridor as any).isBlocked;
            return (
              <button
                key={corridor.corridorId}
                onClick={async () => {
                  try {
                    await getApiClient().toggleBlockade(corridor.corridorId, !isBlocked);
                    // Invalidate caches to refresh React Query feeds
                    queryClient.invalidateQueries({ queryKey: ['corridorRisks'] });
                    queryClient.invalidateQueries({ queryKey: ['vessels'] });
                    queryClient.invalidateQueries({ queryKey: ['risk'] });
                    queryClient.invalidateQueries({ queryKey: ['recommendation'] });
                  } catch (e) {
                    console.error(e);
                  }
                }}
                className={cn(
                  "px-3 py-1.5 rounded-sm border font-mono text-[10px] uppercase transition-all tracking-wider flex items-center gap-2",
                  isBlocked
                    ? "bg-tier-crisis/20 border-tier-crisis text-tier-crisis font-semibold hover:bg-tier-crisis/30"
                    : "bg-abyss/40 border-rule text-mute hover:border-haze hover:text-ink"
                )}
              >
                <span className={cn("h-1.5 w-1.5 rounded-full", isBlocked ? "bg-tier-crisis animate-ping" : "bg-mute")} />
                {corridor.name}: {isBlocked ? "CLOSED" : "OPEN"}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <RiskGaugePanel routeId={routeId} />
        </div>
        <div className="lg:col-span-4">
          <ShipmentStatusPanel />
        </div>
        <div className="lg:col-span-4">
          <CorridorHeatmapMini />
        </div>
      </div>
    </Page>
  );
}

function shipmentStatus(v: Vessel): { label: string; dot: string; tone: 'optimal' | 'disruption' | 'crisis' } {
  if (!v.deviation) return { label: 'On time', dot: 'bg-tier-optimal', tone: 'optimal' };
  if (v.deviation.magnitude > 0.66) return { label: 'Stopped', dot: 'bg-tier-crisis', tone: 'crisis' };
  return { label: 'Delayed', dot: 'bg-tier-disruption', tone: 'disruption' };
}

function ShipmentStatusPanel() {
  const vessels = useVessels();
  const navigate = useNavigate();
  const setVessel = useSelectionStore((s) => s.setVessel);
  const setGlobeEntity = useSelectionStore((s) => s.setGlobeEntity);
  const selectedVesselId = useSelectionStore((s) => s.vesselId);
  const [filter, setFilter] = useState<'all' | 'deviations' | 'ontime'>('all');

  const handleSelectVessel = (vesselId: string) => {
    setVessel(vesselId);
    setGlobeEntity({ type: 'vessel', id: vesselId });
  };

  return (
    <Panel
      title="Live Shipment Status"
      ribbon={{ feed: 'LIVE', updatedAt: vessels.dataUpdatedAt ? new Date(vessels.dataUpdatedAt).toISOString() : undefined }}
      className="h-full"
      action={
        <div className="flex items-center gap-2">
          <div className="flex gap-1 rounded bg-abyss/60 p-0.5 border border-hairline/60">
            {(['all', 'deviations', 'ontime'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cn(
                  'px-1.5 py-0.5 font-mono text-[10px] uppercase rounded transition-colors',
                  filter === f
                    ? 'bg-signal/20 text-signal font-semibold'
                    : 'text-mute hover:text-ink',
                )}
              >
                {f === 'all' ? 'All' : f === 'deviations' ? 'Deviations' : 'On Time'}
              </button>
            ))}
          </div>
          <button
            onClick={() => navigate('/globe')}
            className="font-mono text-2xs uppercase tracking-wider text-signal hover:text-ink ml-1"
          >
            Globe →
          </button>
        </div>
      }
    >
      <DataState
        isLoading={vessels.isLoading}
        isError={vessels.isError}
        data={vessels.data}
        onRetry={() => vessels.refetch()}
      >
        {(data) => {
          const filtered = data.filter((v) => {
            if (filter === 'deviations') return !!v.deviation;
            if (filter === 'ontime') return !v.deviation;
            return true;
          });

          return (
            <ul className="max-h-[26rem] space-y-1.5 overflow-y-auto pr-1">
              {filtered
                .sort((a, b) => (b.deviation?.magnitude ?? 0) - (a.deviation?.magnitude ?? 0))
                .map((v) => {
                  const st = shipmentStatus(v);
                  const eta = 4 + Math.round(seeded(v.id.length * 2.3) * 26);
                  const isSelected = selectedVesselId === v.id;

                  return (
                    <li
                      key={v.id}
                      onClick={() => handleSelectVessel(v.id)}
                      className={cn(
                        'flex items-center gap-2.5 rounded-sm border px-2.5 py-2 cursor-pointer transition-all hover:border-signal/50',
                        isSelected
                          ? 'border-signal bg-signal/10'
                          : 'border-rule bg-abyss/40 hover:bg-abyss/70',
                      )}
                    >
                      <span className={cn('h-2 w-2 shrink-0 rounded-full', st.dot, st.tone !== 'optimal' && 'animate-pulse')} aria-hidden />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate font-display text-sm font-semibold text-ink">{v.name}</span>
                          <span className="font-mono text-2xs text-haze">{v.vesselClass}</span>
                          <span className="font-mono text-[9px] text-haze">[{v.flag}]</span>
                        </div>

                        <p className="font-mono text-2xs text-haze mt-0.5">
                          → <span className="text-ink font-medium">{PORTS[v.corridorId] ?? 'India'}</span> · Cargo:{' '}
                          <span className="text-signal/90 font-medium">{v.cargo}</span>
                        </p>

                        {v.deviation && (
                          <p className="font-mono text-[10px] text-tier-crisis mt-0.5 flex items-center gap-1">
                            <span className="h-1 w-1 rounded-full bg-tier-crisis animate-ping" />
                            Anomaly: {v.deviation.type.replace('_', ' ')} ({v.speed.toFixed(1)}kn vs {v.baselineSpeed}kn)
                          </p>
                        )}
                      </div>

                      <div className="shrink-0 text-right">
                        <p className="font-mono text-2xs font-bold tabular-nums text-ink">
                          {st.tone === 'crisis' ? 'HALTED' : `${eta}h ETA`}
                        </p>
                        <p className={cn(
                          'font-mono text-[10px] uppercase font-semibold',
                          st.tone === 'optimal' ? 'text-tier-optimal' : st.tone === 'disruption' ? 'text-tier-disruption' : 'text-tier-crisis'
                        )}>
                          {st.label}
                        </p>
                        <p className="font-mono text-[10px] text-haze">{v.speed.toFixed(1)} kn</p>
                      </div>
                    </li>
                  );
                })}
            </ul>
          );
        }}
      </DataState>
    </Panel>
  );
}
