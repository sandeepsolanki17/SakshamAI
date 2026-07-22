import { cn } from '@/lib/cn';
import { useAlertStore } from '@/store/alertStore';
import { useReducedMotion } from '@/lib/useReducedMotion';

/** Global alert bell — persistent source of truth. Opens the detail drawer. */
export function AlertBell() {
  const reduced = useReducedMotion();
  const openDrawer = useAlertStore((s) => s.openDrawer);
  const unread = useAlertStore((s) => s.alerts.filter((a) => !a.read).length);
  const degraded = useAlertStore((s) => s.alerts.slice(0, 6).some((a) => a.degraded));

  return (
    <button
      onClick={() => openDrawer()}
      className="relative flex h-9 w-9 items-center justify-center rounded-sm border border-rule text-haze transition-colors hover:border-beacon hover:text-beacon"
      aria-label={`Alerts${unread ? `, ${unread} unread` : ''}`}
    >
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
        <path
          d="M12 3a6 6 0 0 0-6 6c0 3-1 5-2 6h16c-1-1-2-3-2-6a6 6 0 0 0-6-6ZM9.5 20a2.5 2.5 0 0 0 5 0"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      {unread > 0 && (
        <span
          className={cn(
            'absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-tier-crisis px-1 font-mono text-[10px] font-bold text-abyss',
            !reduced && 'animate-pulse',
          )}
        >
          {unread > 9 ? '9+' : unread}
        </span>
      )}
      {degraded && (
        <span
          className="absolute -bottom-0.5 left-1/2 h-1 w-1 -translate-x-1/2 rounded-full bg-tier-friction"
          title="Degraded feed"
          aria-hidden
        />
      )}
    </button>
  );
}
