import { Marquee } from '@/components/fx/Marquee';
import { useAlertStore } from '@/store/alertStore';
import { fmtTime } from '@/lib/format';
import type { AlertSeverity } from '@/types';

const DOT: Record<AlertSeverity, string> = {
  info: 'bg-beacon',
  warning: 'bg-tier-friction',
  critical: 'bg-tier-crisis',
};

/** Magic-UI-style scrolling ribbon of recent events under the top nav. */
export function AlertTicker() {
  // Select the stable array reference; slice in render. Returning a fresh array
  // from the selector would trip React's useSyncExternalStore infinite loop.
  const allAlerts = useAlertStore((s) => s.alerts);
  const alerts = allAlerts.slice(0, 10);
  if (alerts.length === 0) return null;

  return (
    <div className="border-b border-rule bg-hull/60">
      <div className="flex items-center">
        <span className="flex shrink-0 items-center gap-1.5 border-r border-rule px-3 py-1.5 font-mono text-[10px] uppercase tracking-ribbon text-beacon">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-beacon" aria-hidden />
          Live feed
        </span>
        {/* Fade masks at both edges so items enter/leave softly instead of
            clipping hard against the label divider. */}
        <Marquee
          className="min-w-0 flex-1 py-1.5 pl-4 [mask-image:linear-gradient(90deg,transparent,black_2rem,black_calc(100%-2rem),transparent)]"
        >
          {alerts.map((a) => (
            <span key={a.id} className="flex items-center gap-2 whitespace-nowrap font-mono text-2xs text-haze">
              <span className={`h-1.5 w-1.5 rounded-full ${DOT[a.severity]}`} aria-hidden />
              <span className="text-ink">{a.title}</span>
              <span className="text-haze/60">· {fmtTime(a.createdAt)}</span>
            </span>
          ))}
        </Marquee>
      </div>
    </div>
  );
}
