import { useEffect, useMemo, useState } from 'react';
import { useCorridorRisks, usePipelines, useSpr, useVessels } from '@/hooks/queries';
import { FACILITIES } from '@/mocks/data/facilities';
import { seeded } from '@/lib/format';
import { cn } from '@/lib/cn';
import { VitalsSlideOver } from './VitalsSlideOver';
import { LiveShipmentStatus } from '../controlroom/LiveShipmentStatus';
import { PerformanceOverview } from '../controlroom/PerformanceOverview';
import { SupplyChainHealth } from '../controlroom/SupplyChainHealth';
import { EnergyResilience } from '../controlroom/EnergyResilience';
import { OnTimeDelivery } from '../controlroom/OnTimeDelivery';
import { EnvironmentalImpact } from '../controlroom/EnvironmentalImpact';
import { RiskMaintenanceEvents } from '../controlroom/RiskMaintenanceEvents';

/**
 * VITALS BAR — the operational vitals strip under the Board (U2). Merges the
 * old Watch Bar posture readout with drill-down access to every analytical
 * panel: each vital expands the EXISTING slide-over pattern with the full
 * panel that used to be a card. Nothing summarized, nothing removed — the
 * seven evidence surfaces (Shipments / Performance / Supply chain /
 * Resilience / Delivery / Environment / Events) are all one press away.
 * Reads in one sweep: posture → exposure → capacity → vitals → feeds → clock.
 */

type VitalId =
  | 'shipments'
  | 'performance'
  | 'supply'
  | 'resilience'
  | 'delivery'
  | 'environment'
  | 'events';

const PANELS: Record<VitalId, { title: string; render: () => React.ReactNode }> = {
  shipments: { title: 'Live Shipment Status', render: () => <LiveShipmentStatus /> },
  performance: { title: 'Performance Overview', render: () => <PerformanceOverview /> },
  supply: { title: 'Supply Chain Health', render: () => <SupplyChainHealth /> },
  resilience: { title: 'Grid & Energy Resilience', render: () => <EnergyResilience /> },
  delivery: { title: 'On-Time Delivery', render: () => <OnTimeDelivery /> },
  environment: { title: 'Environmental Impact', render: () => <EnvironmentalImpact /> },
  events: { title: 'Risk & Maintenance Events', render: () => <RiskMaintenanceEvents /> },
};

export function VitalsBar() {
  const risks = useCorridorRisks();
  const pipelines = usePipelines();
  const spr = useSpr();
  const vessels = useVessels();
  const [now, setNow] = useState(() => new Date());
  const [open, setOpen] = useState<VitalId | null>(null);

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const corridorList = risks.data ?? [];
  const elevated = corridorList.filter(
    (r) => r.riskTier === 'significant_disruption' || r.riskTier === 'critical_crisis',
  );
  const watch = corridorList.filter((r) => r.riskTier === 'early_friction');

  const feeds = pipelines.data ?? [];
  const degradedFeeds = feeds.filter((p) => p.enabled && p.degraded);
  const offlineFeeds = feeds.filter((p) => !p.enabled);

  const activeSites = FACILITIES.filter((f) => f.status !== 'disrupted').length;
  const deviating = (vessels.data ?? []).filter((v) => v.deviation).length;
  const underway = (vessels.data ?? []).length;

  // Same deterministic series the Delivery panel charts — one truth.
  const onTime = useMemo(() => {
    const days = [0, 1, 2, 3, 4, 5, 6].map((i) => Math.round(82 + seeded(i * 4.4 + 1) * 16));
    return Math.round(days.reduce((a, b) => a + b, 0) / days.length);
  }, []);

  const posture =
    elevated.length > 0
      ? { label: `${elevated.length} corridor${elevated.length > 1 ? 's' : ''} elevated`, cls: 'text-tier-disruption', dot: 'bg-tier-disruption' }
      : watch.length > 0
        ? { label: `${watch.length} corridor${watch.length > 1 ? 's' : ''} on watch`, cls: 'text-tier-friction', dot: 'bg-tier-friction' }
        : { label: 'Posture nominal', cls: 'text-tier-optimal', dot: 'bg-tier-optimal' };

  const feedState =
    offlineFeeds.length > 0
      ? { label: `${offlineFeeds.length} feed${offlineFeeds.length > 1 ? 's' : ''} offline`, cls: 'text-tier-crisis', dot: 'bg-tier-crisis' }
      : degradedFeeds.length > 0
        ? { label: `${degradedFeeds.length} feed${degradedFeeds.length > 1 ? 's' : ''} degraded`, cls: 'text-tier-friction', dot: 'bg-tier-friction' }
        : { label: `${feeds.length}/${feeds.length} feeds nominal`, cls: 'text-tier-optimal', dot: 'bg-tier-optimal' };

  const sprLow = spr.data ? spr.data.daysCover < spr.data.targetDays * 0.85 : false;
  const active = open ? PANELS[open] : null;

  return (
    <>
      <div
        className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-sm border border-hairline bg-hull/80 px-3.5 py-2 shadow-e1"
        aria-label="Operational vitals"
      >
        {/* Posture sweep */}
        <span className={cn('flex items-center gap-1.5 font-mono text-2xs uppercase tracking-wider', posture.cls)}>
          <span className={cn('h-1.5 w-1.5 rounded-full animate-pulse', posture.dot)} aria-hidden />
          {posture.label}
        </span>
        <Rule />
        <Fig label="Sites" value={`${activeSites}/${FACILITIES.length}`} />
        <Fig label="SPR" value={spr.data ? `${spr.data.daysCover.toFixed(1)}d` : '—'} warn={sprLow} />
        <Fig label="Deviating" value={String(deviating)} warn={deviating > 0} />
        <Rule />

        {/* Vitals — each opens its full panel in the slide-over */}
        <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Vitals drill-downs">
          <Vital id="shipments" label="Shipments" value={String(underway)} open={open} onOpen={setOpen} />
          <Vital id="delivery" label="On-time" value={`${onTime}%`} open={open} onOpen={setOpen} />
          <Vital id="resilience" label="Resilience" open={open} onOpen={setOpen} />
          <Vital id="supply" label="Supply chain" open={open} onOpen={setOpen} />
          <Vital id="performance" label="Performance" open={open} onOpen={setOpen} />
          <Vital id="environment" label="Environment" open={open} onOpen={setOpen} />
          <Vital id="events" label="Events" open={open} onOpen={setOpen} />
        </div>

        {/* Feeds + clock — right edge */}
        <span className={cn('ml-auto flex items-center gap-1.5 font-mono text-2xs uppercase tracking-wider', feedState.cls)}>
          <span className={cn('h-1.5 w-1.5 rounded-full', feedState.dot)} aria-hidden />
          {feedState.label}
        </span>
        <span className="flex items-baseline gap-2">
          <span className="font-mono text-sm tabular-nums text-ink">
            {now.toLocaleTimeString('en-GB', { hour12: false })}
          </span>
          <span className="hidden font-mono text-2xs text-mute xl:inline">
            {now.toLocaleDateString('en-GB', { weekday: 'short', day: '2-digit', month: 'short' })} IST
          </span>
        </span>
      </div>

      <VitalsSlideOver title={active?.title ?? ''} open={open !== null} onClose={() => setOpen(null)}>
        {active?.render()}
      </VitalsSlideOver>
    </>
  );
}

function Rule() {
  return <span className="hidden h-4 w-px bg-hairline md:block" aria-hidden />;
}

function Fig({ label, value, warn = false }: { label: string; value: string; warn?: boolean }) {
  return (
    <span className="font-mono text-2xs text-mute">
      {label} <span className={cn('tabular-nums', warn ? 'text-tier-friction' : 'text-ink')}>{value}</span>
    </span>
  );
}

function Vital({
  id,
  label,
  value,
  open,
  onOpen,
}: {
  id: VitalId;
  label: string;
  value?: string;
  open: VitalId | null;
  onOpen: (id: VitalId | null) => void;
}) {
  const isOpen = open === id;
  return (
    <button
      onClick={() => onOpen(isOpen ? null : id)}
      aria-expanded={isOpen}
      aria-haspopup="dialog"
      className={cn(
        'flex items-center gap-1.5 rounded-sm border px-2 py-1 font-mono text-[10px] uppercase tracking-wider transition-colors',
        'focus-visible:outline focus-visible:outline-2 focus-visible:outline-beacon',
        isOpen
          ? 'border-beacon/60 bg-beacon/10 text-beacon'
          : 'border-hairline text-mute hover:border-beacon/50 hover:text-ink',
      )}
    >
      {label}
      {value && <span className="tabular-nums text-ink">{value}</span>}
    </button>
  );
}
