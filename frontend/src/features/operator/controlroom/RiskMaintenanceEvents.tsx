import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Panel } from '@/components/ui/Panel';
import { seeded } from '@/lib/format';
import { cn } from '@/lib/cn';
import { FACILITIES } from '@/mocks/data/facilities';

type Severity = 'High' | 'Medium' | 'Low';

const SEV_STYLE: Record<Severity, string> = {
  High: 'text-tier-crisis border-tier-crisis/40 bg-tier-crisis/10',
  Medium: 'text-tier-disruption border-tier-disruption/40 bg-tier-disruption/10',
  Low: 'text-mute border-hairline bg-abyss/40',
};

const EVENT_TYPES = ['Turnaround', 'Inspection', 'Catalyst change', 'Valve overhaul', 'Berth dredging', 'Pump maintenance'];

interface Event {
  id: string;
  facility: string;
  type: string;
  date: string;
  severity: Severity;
}

/** Risk & Maintenance Events — upcoming events across all facilities, severity-tagged. */
export function RiskMaintenanceEvents() {
  const navigate = useNavigate();

  const events = useMemo<Event[]>(() => {
    const sevs: Severity[] = ['High', 'Medium', 'Low'];
    return FACILITIES.slice(0, 8)
      .map((f, i) => {
        const s = seeded(f.id.length * 3 + i * 2.7);
        const days = 1 + Math.round(s * 30);
        const d = new Date(Date.now() + days * 86_400_000);
        const severity =
          f.status === 'disrupted' ? 'High' : f.status === 'at_risk' ? 'Medium' : sevs[Math.floor(s * 3)];
        return {
          id: `${f.id}-ev`,
          facility: f.short,
          type: EVENT_TYPES[Math.floor(seeded(i + f.id.length) * EVENT_TYPES.length)],
          date: d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' }),
          severity: severity as Severity,
        };
      })
      .sort((a, b) => sevs.indexOf(a.severity) - sevs.indexOf(b.severity));
  }, []);

  return (
    <Panel
      title="Risk & Maintenance Events"
      action={
        <button
          onClick={() => navigate('/alerts')}
          className="font-mono text-2xs uppercase tracking-wider text-signal hover:text-ink"
        >
          View All →
        </button>
      }
      className="h-full"
      bodyClassName="p-2"
    >
      <ul className="max-h-[15.5rem] space-y-1 overflow-y-auto pr-1">
        {events.map((e) => (
          <li key={e.id} className="flex items-center gap-2 rounded-sm border border-hairline/60 bg-abyss/40 px-2.5 py-1.5">
            <div className="min-w-0 flex-1">
              <p className="truncate font-display text-2xs font-semibold text-ink">{e.facility}</p>
              <p className="truncate font-mono text-[10px] text-mute">{e.type} · {e.date}</p>
            </div>
            <span className={cn('shrink-0 rounded-sm border px-1.5 py-px font-mono text-[10px] uppercase tracking-wider', SEV_STYLE[e.severity])}>
              {e.severity}
            </span>
          </li>
        ))}
      </ul>
    </Panel>
  );
}
