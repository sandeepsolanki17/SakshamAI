import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Page, PageHeader } from '@/components/layout/PageHeader';
import { Panel } from '@/components/ui/Panel';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/states';
import { TierBadge } from '@/components/ui/TierBadge';
import { useAlertStore } from '@/store/alertStore';
import { fmtDateTime } from '@/lib/format';
import { cn } from '@/lib/cn';
import { useReducedMotion } from '@/lib/useReducedMotion';
import type { AlertSeverity } from '@/types';

const SEV_STYLE: Record<AlertSeverity, string> = {
  info: 'border-l-signal',
  warning: 'border-l-tier-friction',
  critical: 'border-l-tier-crisis',
};

type Filter = 'all' | 'critical' | 'warning' | 'degraded';

export function AlertsView() {
  const alerts = useAlertStore((s) => s.alerts);
  const markAllRead = useAlertStore((s) => s.markAllRead);
  const reduced = useReducedMotion();
  const [filter, setFilter] = useState<Filter>('all');

  // Mark everything read on entry (this is the alerts inbox).
  useEffect(() => {
    markAllRead();
  }, [markAllRead]);

  const filtered = useMemo(() => {
    if (filter === 'all') return alerts;
    if (filter === 'degraded') return alerts.filter((a) => a.degraded);
    return alerts.filter((a) => a.severity === filter);
  }, [alerts, filter]);

  const counts = useMemo(
    () => ({
      all: alerts.length,
      critical: alerts.filter((a) => a.severity === 'critical').length,
      warning: alerts.filter((a) => a.severity === 'warning').length,
      degraded: alerts.filter((a) => a.degraded).length,
    }),
    [alerts],
  );

  return (
    <Page>
      <PageHeader eyebrow="Real-time feed" title="Alerts & Events">
        <div className="flex items-center gap-1.5">
          {(['all', 'critical', 'warning', 'degraded'] as Filter[]).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={cn(
                'rounded-sm border px-2.5 py-1.5 font-mono text-2xs uppercase tracking-wider transition-colors',
                filter === f
                  ? 'border-signal/50 bg-signal/10 text-signal'
                  : 'border-hairline text-mute hover:text-ink',
              )}
            >
              {f} <span className="opacity-60">{counts[f]}</span>
            </button>
          ))}
        </div>
      </PageHeader>

      <Panel
        title="Event History"
        ribbon={{ feed: 'LIVE', extra: [`${alerts.length} events`] }}
        action={
          <Button size="sm" variant="ghost" onClick={markAllRead}>
            Mark all read
          </Button>
        }
      >
        {filtered.length === 0 ? (
          <EmptyState
            title="No matching alerts"
            message="Tier-change and degraded-feed events will appear here as they occur."
          />
        ) : (
          <ul className="space-y-2">
            {filtered.map((a, i) => (
              <motion.li
                key={a.id}
                initial={reduced ? { opacity: 0 } : { opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: reduced ? 0 : Math.min(i * 0.03, 0.3) }}
                className={cn(
                  'rounded-sm border border-hairline border-l-2 bg-void/40 p-3',
                  SEV_STYLE[a.severity],
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-sm font-semibold text-ink">{a.title}</span>
                      {a.toTier && <TierBadge tier={a.toTier} short />}
                      {a.degraded && (
                        <span className="rounded-sm border border-tier-friction/40 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-tier-friction">
                          partial data
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-mute">{a.body}</p>
                  </div>
                  <span className="shrink-0 font-mono text-2xs text-mute/70">
                    {fmtDateTime(a.createdAt)}
                  </span>
                </div>
              </motion.li>
            ))}
          </ul>
        )}
      </Panel>
    </Page>
  );
}
