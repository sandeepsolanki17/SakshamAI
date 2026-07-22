import { AnimatePresence, motion } from 'framer-motion';
import { useAlertStore } from '@/store/alertStore';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/states';
import { fmtDateTime, fmtTime } from '@/lib/format';
import { cn } from '@/lib/cn';
import { useReducedMotion } from '@/lib/useReducedMotion';
import type { AlertEvent, AlertSeverity } from '@/types';

const SEV: Record<AlertSeverity, { dot: string; text: string; label: string }> = {
  info: { dot: 'bg-beacon', text: 'text-beacon', label: 'Info' },
  warning: { dot: 'bg-tier-friction', text: 'text-tier-friction', label: 'Warning' },
  critical: { dot: 'bg-tier-crisis', text: 'text-tier-crisis', label: 'Critical' },
};

/**
 * The persistent source of truth for alerts: a slide-over reachable from the bell
 * or any toast. Lists events (unresolved first) and drills into full detail with
 * recommended action, assigned team, and acknowledge/resolve.
 */
export function AlertDrawer() {
  const open = useAlertStore((s) => s.drawerOpen);
  const close = useAlertStore((s) => s.closeDrawer);
  const alerts = useAlertStore((s) => s.alerts);
  const selectedId = useAlertStore((s) => s.selectedAlertId);
  const select = useAlertStore((s) => s.select);
  const reduced = useReducedMotion();

  const selected = alerts.find((a) => a.id === selectedId) ?? null;
  const sorted = [...alerts].sort((a, b) => {
    const rank = (x: AlertEvent) => (x.resolved ? 2 : x.acknowledged ? 1 : 0);
    if (rank(a) !== rank(b)) return rank(a) - rank(b);
    return b.createdAt.localeCompare(a.createdAt);
  });
  const activeCount = alerts.filter((a) => !a.resolved).length;

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-50 bg-abyss/50 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={close}
            aria-hidden
          />
          <motion.aside
            role="dialog"
            aria-label="Alerts"
            className="fixed right-0 top-0 z-50 flex h-full w-[min(26rem,100vw)] flex-col border-l border-rule bg-hull shadow-panel"
            initial={reduced ? { opacity: 0 } : { x: '100%' }}
            animate={reduced ? { opacity: 1 } : { x: 0 }}
            exit={reduced ? { opacity: 0 } : { x: '100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 34 }}
          >
            <header className="flex items-center justify-between border-b border-rule px-4 py-3">
              <div className="flex items-center gap-2">
                {selected && (
                  <button
                    onClick={() => select(null)}
                    className="font-mono text-2xs text-haze hover:text-ink"
                    aria-label="Back to all alerts"
                  >
                    ←
                  </button>
                )}
                <h2 className="font-display text-sm font-bold text-ink">
                  {selected ? 'Alert detail' : 'Alerts'}
                </h2>
                {!selected && (
                  <span className="rounded-sm border border-rule px-1.5 py-0.5 font-mono text-[10px] text-haze">
                    {activeCount} active
                  </span>
                )}
              </div>
              <button onClick={close} className="font-mono text-sm text-haze hover:text-ink" aria-label="Close">
                ✕
              </button>
            </header>

            <div className="flex-1 overflow-y-auto">
              {alerts.length === 0 ? (
                <div className="p-4">
                  <EmptyState title="No alerts" message="Tier-change and degraded-feed events appear here." />
                </div>
              ) : selected ? (
                <Detail alert={selected} />
              ) : (
                <ul className="divide-y divide-rule/50">
                  {sorted.map((a) => (
                    <li key={a.id}>
                      <button
                        onClick={() => select(a.id)}
                        className="flex w-full items-start gap-2.5 px-4 py-3 text-left transition-colors hover:bg-steel/50"
                      >
                        <span className={cn('mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full', SEV[a.severity].dot)} aria-hidden />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate font-display text-xs font-semibold text-ink">{a.facility ?? 'Corridor'}</span>
                            <span className="shrink-0 font-mono text-[10px] text-haze/70">{fmtTime(a.createdAt)}</span>
                          </div>
                          <p className="mt-0.5 truncate text-2xs text-haze">{a.title}</p>
                          <div className="mt-1 flex items-center gap-1.5">
                            <StatusChip alert={a} />
                            {a.degraded && <span className="font-mono text-[10px] uppercase tracking-wider text-tier-friction">partial</span>}
                          </div>
                        </div>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}

function StatusChip({ alert }: { alert: AlertEvent }) {
  if (alert.resolved)
    return <span className="rounded-sm border border-tier-optimal/40 px-1.5 py-px font-mono text-[10px] uppercase tracking-wider text-tier-optimal">resolved</span>;
  if (alert.acknowledged)
    return <span className="rounded-sm border border-beacon/40 px-1.5 py-px font-mono text-[10px] uppercase tracking-wider text-beacon">ack'd</span>;
  return <span className="rounded-sm border border-rule px-1.5 py-px font-mono text-[10px] uppercase tracking-wider text-haze">new</span>;
}

function Detail({ alert }: { alert: AlertEvent }) {
  const acknowledge = useAlertStore((s) => s.acknowledge);
  const resolve = useAlertStore((s) => s.resolve);
  const sev = SEV[alert.severity];

  return (
    <div className="space-y-4 p-4">
      <div>
        <div className="flex items-center gap-2">
          <span className={cn('h-2 w-2 rounded-full', sev.dot)} aria-hidden />
          <span className={cn('font-mono text-2xs uppercase tracking-ribbon', sev.text)}>{sev.label}</span>
          <StatusChip alert={alert} />
        </div>
        <h3 className="mt-2 font-display text-base font-semibold leading-snug text-ink">{alert.title}</h3>
        <p className="mt-1 text-xs leading-relaxed text-haze">{alert.body}</p>
      </div>

      <dl className="grid grid-cols-2 gap-2">
        <Field label="Facility" value={alert.facility ?? '—'} />
        <Field label="Logged" value={fmtDateTime(alert.createdAt)} />
        <Field label="Assigned to" value={alert.assignedTeam ?? 'Unassigned'} />
        <Field label="Data quality" value={alert.degraded ? 'Partial' : 'Nominal'} tone={alert.degraded ? 'warn' : 'ok'} />
      </dl>

      {alert.recommendedAction && (
        <div className="rounded-sm border border-beacon/30 bg-beacon/5 p-3">
          <p className="eyebrow mb-1 text-beacon">Recommended action</p>
          <p className="text-xs leading-relaxed text-ink">{alert.recommendedAction}</p>
        </div>
      )}

      <div className="flex gap-2 pt-1">
        <Button
          variant="outline"
          size="sm"
          className="flex-1"
          disabled={alert.acknowledged}
          onClick={() => acknowledge(alert.id)}
        >
          {alert.acknowledged ? 'Acknowledged' : 'Acknowledge'}
        </Button>
        <Button
          variant="primary"
          size="sm"
          className="flex-1"
          disabled={alert.resolved}
          onClick={() => resolve(alert.id)}
        >
          {alert.resolved ? 'Resolved' : 'Resolve'}
        </Button>
      </div>
    </div>
  );
}

function Field({ label, value, tone }: { label: string; value: string; tone?: 'ok' | 'warn' }) {
  return (
    <div className="rounded-sm border border-rule bg-abyss/40 px-2.5 py-2">
      <dt className="eyebrow">{label}</dt>
      <dd className={cn('mt-0.5 text-2xs', tone === 'warn' ? 'text-tier-friction' : tone === 'ok' ? 'text-tier-optimal' : 'text-ink')}>
        {value}
      </dd>
    </div>
  );
}
