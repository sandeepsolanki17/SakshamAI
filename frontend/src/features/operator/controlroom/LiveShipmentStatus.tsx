import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Panel } from '@/components/ui/Panel';
import { DataState } from '@/components/ui/states';
import { SkeletonLines } from '@/components/ui/Skeleton';
import { useVessels } from '@/hooks/queries';
import { useSelectionStore } from '@/store/selectionStore';
import { seeded } from '@/lib/format';
import { cn } from '@/lib/cn';
import type { Vessel } from '@/types';
import { StatusDot } from './parts';

const DEST: Record<string, string> = {
  hormuz: 'Jamnagar, IN',
  red_sea: 'Vadinar, IN',
  arabian_sea: 'Cochin, IN',
  malacca: 'Paradip, IN',
};

function shipmentState(v: Vessel): { label: string; tone: 'optimal' | 'disruption' | 'crisis' } {
  if (!v.deviation) return { label: 'On time', tone: 'optimal' };
  if (v.deviation.magnitude > 0.66) return { label: 'Stopped', tone: 'crisis' };
  return { label: 'Delayed', tone: 'disruption' };
}

/** Live Shipment Status — interactive active-vessel list with status, destination, speed, cargo & ETA. */
export function LiveShipmentStatus() {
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
      className="h-full"
      bodyClassName="p-2"
    >
      <DataState
        isLoading={vessels.isLoading}
        isError={vessels.isError}
        data={vessels.data}
        onRetry={() => vessels.refetch()}
        loading={<div className="p-2"><SkeletonLines rows={6} /></div>}
        isEmpty={(d) => d.length === 0}
        errorMessage="Vessel shipment feed unavailable."
      >
        {(data) => {
          const filtered = data.filter((v) => {
            if (filter === 'deviations') return !!v.deviation;
            if (filter === 'ontime') return !v.deviation;
            return true;
          });

          return (
            <ul className="max-h-[24rem] space-y-1.5 overflow-y-auto pr-1">
              {filtered
                .sort((a, b) => (b.deviation?.magnitude ?? 0) - (a.deviation?.magnitude ?? 0))
                .map((v) => {
                  const st = shipmentState(v);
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
                          : 'border-hairline/60 bg-abyss/40 hover:bg-abyss/70',
                      )}
                    >
                      <StatusDot tone={st.tone} pulse={st.tone !== 'optimal'} />

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-1.5">
                          <span className="truncate font-mono text-xs font-semibold text-ink">{v.name}</span>
                          <span className="rounded bg-paper/10 px-1 font-mono text-[9px] uppercase text-mute">
                            {v.vesselClass}
                          </span>
                          <span className="font-mono text-[9px] text-haze">[{v.flag}]</span>
                        </div>

                        <p className="font-mono text-[10px] text-mute mt-0.5">
                          → <span className="text-ink font-medium">{DEST[v.corridorId] ?? 'India'}</span> · Cargo:{' '}
                          <span className="text-signal/90 font-medium">{v.cargo}</span>
                        </p>

                        {v.deviation && (
                          <p className="font-mono text-[9px] text-tier-crisis mt-0.5 flex items-center gap-1">
                            <span className="h-1 w-1 rounded-full bg-tier-crisis animate-ping" />
                            Anomaly: {v.deviation.type.replace('_', ' ')} (speed {v.speed.toFixed(1)}kn / {v.baselineSpeed}kn baseline)
                          </p>
                        )}
                      </div>

                      <div className="shrink-0 text-right">
                        <p className="font-mono text-xs font-bold tabular-nums text-ink">
                          {st.tone === 'crisis' ? 'STATIONARY' : `${eta}h ETA`}
                        </p>
                        <p
                          className={cn(
                            'font-mono text-[10px] uppercase tracking-wider font-semibold',
                            st.tone === 'optimal'
                              ? 'text-tier-optimal'
                              : st.tone === 'disruption'
                              ? 'text-tier-disruption'
                              : 'text-tier-crisis',
                          )}
                        >
                          {st.label}
                        </p>
                        <p className="font-mono text-[9px] text-mute">{v.speed.toFixed(1)} kn</p>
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
