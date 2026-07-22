import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { fmtTime } from '@/lib/format';
import { useAlertStore, type Toast as ToastModel } from '@/store/alertStore';
import { useReducedMotion } from '@/lib/useReducedMotion';
import type { AlertEvent, AlertSeverity } from '@/types';

const SEV_ACCENT: Record<AlertSeverity, string> = {
  info: 'border-l-beacon',
  warning: 'border-l-tier-friction',
  critical: 'border-l-tier-crisis',
};
const SEV_ICON: Record<AlertSeverity, string> = { info: 'ℹ', warning: '▲', critical: '⬤' };
const SEV_ICON_COLOR: Record<AlertSeverity, string> = {
  info: 'text-beacon',
  warning: 'text-tier-friction',
  critical: 'text-tier-crisis',
};

const AUTO_DISMISS_MS = 5500;

/**
 * Corner toast stack. Debounced/grouped upstream in alertStore (bursts collapse
 * into an "N new" toast). Max 3 on screen, auto-dismiss with hover-pause, always
 * manually dismissible, click opens the full detail drawer.
 */
export function Toaster() {
  const toasts = useAlertStore((s) => s.toasts);
  const dismiss = useAlertStore((s) => s.dismissToast);
  const openDrawer = useAlertStore((s) => s.openDrawer);
  const alerts = useAlertStore((s) => s.alerts);
  const reduced = useReducedMotion();

  const alertById = (id: string): AlertEvent | undefined => alerts.find((a) => a.id === id);

  return (
    <div className="pointer-events-none fixed bottom-5 right-5 z-50 flex w-[min(22rem,calc(100vw-2rem))] flex-col gap-2">
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <ToastShell key={t.id} onExpire={() => dismiss(t.id)} reduced={reduced}>
            {t.kind === 'group' ? (
              <GroupCard
                count={t.count}
                onClick={() => {
                  openDrawer(t.latestId);
                  dismiss(t.id);
                }}
                onDismiss={() => dismiss(t.id)}
              />
            ) : (
              <SingleCard
                alert={alertById(t.id) ?? t.alert}
                onClick={() => {
                  openDrawer(t.id);
                  dismiss(t.id);
                }}
                onDismiss={() => dismiss(t.id)}
              />
            )}
          </ToastShell>
        ))}
      </AnimatePresence>
    </div>
  );
}

function SingleCard({
  alert,
  onClick,
  onDismiss,
}: {
  alert: AlertEvent;
  onClick: () => void;
  onDismiss: () => void;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onClick()}
      className={cn(
        'pointer-events-auto cursor-pointer rounded-sm border border-rule border-l-2 bg-steel/95 p-3 shadow-panel backdrop-blur transition-colors hover:border-beacon/60',
        SEV_ACCENT[alert.severity],
      )}
    >
      <div className="flex items-start gap-2">
        <span className={cn('mt-0.5 font-mono text-2xs', SEV_ICON_COLOR[alert.severity])} aria-hidden>
          {SEV_ICON[alert.severity]}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <p className="truncate font-display text-xs font-semibold text-ink">
              {alert.facility ?? 'Corridor'}
            </p>
            <button
              onClick={(e) => {
                e.stopPropagation();
                onDismiss();
              }}
              className="font-mono text-2xs text-haze hover:text-ink"
              aria-label="Dismiss"
            >
              ✕
            </button>
          </div>
          <p className="mt-0.5 truncate text-2xs text-haze">{alert.title}</p>
          <div className="mt-1 flex items-center gap-2 font-mono text-[10px] uppercase tracking-wider text-haze/70">
            <span>{fmtTime(alert.createdAt)}</span>
            {alert.degraded && <span className="text-tier-friction">· partial data</span>}
            <span className="ml-auto text-beacon">details →</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function GroupCard({
  count,
  onClick,
  onDismiss,
}: {
  count: number;
  onClick: () => void;
  onDismiss: () => void;
}) {
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && onClick()}
      className="pointer-events-auto flex cursor-pointer items-center gap-2 rounded-sm border border-beacon/40 bg-steel/95 p-3 shadow-panel backdrop-blur transition-colors hover:border-beacon"
    >
      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-beacon/15 font-mono text-2xs text-beacon">
        +{count}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-display text-xs font-semibold text-ink">{count} more new alerts</p>
        <p className="font-mono text-[10px] uppercase tracking-wider text-beacon">Open feed →</p>
      </div>
      <button
        onClick={(e) => {
          e.stopPropagation();
          onDismiss();
        }}
        className="font-mono text-2xs text-haze hover:text-ink"
        aria-label="Dismiss"
      >
        ✕
      </button>
    </div>
  );
}

/** Motion wrapper + auto-dismiss timer with hover-pause. */
function ToastShell({
  children,
  onExpire,
  reduced,
}: {
  children: React.ReactNode;
  onExpire: () => void;
  reduced: boolean;
}) {
  const [paused, setPaused] = useState(false);
  const remaining = useRef(AUTO_DISMISS_MS);
  const startedAt = useRef(Date.now());

  useEffect(() => {
    if (paused) return;
    startedAt.current = Date.now();
    const t = setTimeout(onExpire, remaining.current);
    return () => {
      clearTimeout(t);
      remaining.current = Math.max(0, remaining.current - (Date.now() - startedAt.current));
    };
  }, [paused, onExpire]);

  return (
    <motion.div
      layout
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      initial={reduced ? { opacity: 0 } : { opacity: 0, x: 40 }}
      animate={reduced ? { opacity: 1 } : { opacity: 1, x: 0 }}
      exit={reduced ? { opacity: 0 } : { opacity: 0, x: 40 }}
      transition={{ type: 'spring', stiffness: 320, damping: 30 }}
    >
      {children}
    </motion.div>
  );
}

// Re-export the model type for callers that need it.
export type { ToastModel };
