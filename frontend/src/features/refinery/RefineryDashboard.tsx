import { useMemo, useState } from 'react';
import { Page, PageHeader } from '@/components/layout/PageHeader';
import { Panel } from '@/components/ui/Panel';
import { StatTile } from '@/components/ui/StatTile';
import { RecommendationPanel } from '@/features/operator/RecommendationPanel';
import { RefineryImage } from '@/components/media/RefineryImage';
import { PLANTS } from '@/mocks/data/refineries';
import { seeded } from '@/lib/format';
import { cn } from '@/lib/cn';

// Refinery → its primary inbound crude route (for the compatibility panel).
const PLANT_ROUTE: Record<string, string> = {
  jamnagar: 'route-basra-jamnagar',
  vadinar:  'route-sidi-kerir-vadinar',
  mundra:   'route-ras-tanura-vadinar',
  cochin:   'route-basra-jamnagar',
  paradip:  'route-ras-tanura-vadinar',
};

type Severity = 'High' | 'Medium' | 'Low';
const SEV_STYLE: Record<Severity, string> = {
  High: 'text-tier-crisis border-tier-crisis/40',
  Medium: 'text-tier-friction border-tier-friction/40',
  Low: 'text-haze border-rule',
};

/** Refinery Manager — scoped to assigned plant: uptime, maintenance, production. */
export function RefineryDashboard() {
  const [plantId, setPlantId] = useState(PLANTS[0].id);
  const plant = PLANTS.find((p) => p.id === plantId) ?? PLANTS[0];
  const routeId = PLANT_ROUTE[plantId] ?? 'route-basra-jamnagar';

  const uptime = useMemo(() => 95 + seeded(plant.id.length * 7) * 4.7, [plant.id]);
  const throughputPct = useMemo(() => 78 + seeded(plant.id.length * 3) * 18, [plant.id]);
  const maintenance = useMemo(() => maintenanceFor(plant.id), [plant.id]);

  return (
    <Page>
      <PageHeader eyebrow={`${plant.location} · Refinery Operations`} title={plant.name}>
        <label className="flex items-center gap-2">
          <span className="eyebrow hidden sm:inline">Facility</span>
          <div className="relative">
            <select
              value={plantId}
              onChange={(e) => setPlantId(e.target.value)}
              className="appearance-none rounded-sm border border-rule bg-steel py-2 pl-3 pr-9 font-mono text-2xs uppercase tracking-wider text-ink hover:border-haze focus:border-beacon"
              aria-label="Select refinery"
            >
              {PLANTS.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
            <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-2xs text-haze">▾</span>
          </div>
        </label>
      </PageHeader>

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatTile label="Refinery Uptime" value={uptime} decimals={1} suffix="%" accent="rgb(var(--c-tier-optimal))" />
        <StatTile label="Throughput" value={throughputPct} decimals={0} suffix="% cap" hint={`${plant.capacityKbd} kbd`} />
        <StatTile label="Crude Cover" value={plant.bufferDays} suffix="d" hint={plant.bufferDays <= 7 ? 'tight' : 'comfortable'} />
        <StatTile label="Max Sulfur Spec" value={plant.maxSulfurPct} decimals={1} suffix="%" hint={`API ${plant.minApiGravity}–${plant.maxApiGravity}°`} />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Panel title="Facility" className="h-full">
            <RefineryImage plantId={plant.id} label={plant.name} className="h-40 rounded-sm border border-rule" />
            <div className="mt-3 grid grid-cols-2 gap-2 font-mono text-2xs">
              <Info label="Capacity" value={`${plant.capacityKbd} kbd`} />
              <Info label="Location" value={plant.location} />
            </div>
          </Panel>
        </div>

        <div className="lg:col-span-4">
          <Panel title="Maintenance Schedule" className="h-full">
            <ul className="space-y-2">
              {maintenance.map((m) => (
                <li key={m.id} className="rounded-sm border border-rule bg-abyss/40 p-2.5">
                  <div className="flex items-center justify-between">
                    <span className="font-display text-sm font-semibold text-ink">{m.unit}</span>
                    <span className={cn('rounded-sm border px-1.5 py-px font-mono text-[10px] uppercase tracking-wider', SEV_STYLE[m.severity])}>
                      {m.severity}
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-2xs text-haze">{m.type} · {m.date}</p>
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        <div className="lg:col-span-4">
          <RecommendationPanel routeId={routeId} />
        </div>
      </div>
    </Page>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-sm border border-rule bg-abyss/40 px-2.5 py-2">
      <div className="eyebrow">{label}</div>
      <div className="mt-0.5 text-ink">{value}</div>
    </div>
  );
}

interface Maint {
  id: string;
  unit: string;
  type: string;
  date: string;
  severity: Severity;
}

function maintenanceFor(plantId: string): Maint[] {
  const units = ['CDU-1', 'FCC Unit', 'Hydrocracker', 'Coker', 'Sulfur Recovery'];
  const types = ['Turnaround', 'Inspection', 'Catalyst change', 'Valve overhaul', 'Preventive'];
  const sevs: Severity[] = ['High', 'Medium', 'Low'];
  return Array.from({ length: 5 }, (_, i) => {
    const s = seeded(plantId.length * 5 + i * 3);
    const days = Math.round(2 + s * 40);
    const d = new Date(Date.now() + days * 86_400_000);
    return {
      id: `${plantId}-m${i}`,
      unit: units[i % units.length],
      type: types[Math.floor(seeded(i + plantId.length) * types.length)],
      date: d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
      severity: sevs[Math.floor(s * sevs.length)],
    };
  }).sort((a, b) => sevs.indexOf(a.severity) - sevs.indexOf(b.severity));
}
