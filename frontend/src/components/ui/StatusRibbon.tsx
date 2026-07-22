import { useEffect, useState } from 'react';
import { cn } from '@/lib/cn';
import { fmtAgo } from '@/lib/format';
import { useReducedMotion } from '@/lib/useReducedMotion';

export interface RibbonProps {
  /** Feed state label, e.g. LIVE / CACHED / DEGRADED. */
  feed?: 'LIVE' | 'CACHED' | 'DEGRADED' | 'OFFLINE';
  /** ISO timestamp of last update; rendered as relative age. */
  updatedAt?: string;
  /** Optional confidence 0–1. */
  confidence?: number;
  /** Extra trailing segments. */
  extra?: string[];
}

const FEED_COLOR: Record<NonNullable<RibbonProps['feed']>, string> = {
  LIVE: 'text-signal',
  CACHED: 'text-mute',
  DEGRADED: 'text-tier-friction',
  OFFLINE: 'text-tier-crisis',
};

function formatUpdAge(updatedAt: string, now: number, feed: string): string {
  const secs = Math.max(0, Math.round((now - new Date(updatedAt).getTime()) / 1000));
  if (feed === 'LIVE' && secs <= 3) {
    return 'UPD JUST NOW';
  }
  return `UPD ${fmtAgo(updatedAt, now)}`;
}

/**
 * The live monospace status ribbon on the top edge of instrument panels.
 * Renders smooth relative age without 0s -> 1s flickering on 1s polling.
 */
export function StatusRibbon({ feed = 'LIVE', updatedAt, confidence, extra }: RibbonProps) {
  const reduced = useReducedMotion();
  const [pulse, setPulse] = useState(false);
  const [now, setNow] = useState(Date.now());

  // Re-render every second so the relative "UPD" age stays current.
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);

  // Only trigger ribbon flash pulse on initial load or non-rapid shifts
  useEffect(() => {
    if (!updatedAt || reduced) return;
    const ageMs = Math.abs(Date.now() - new Date(updatedAt).getTime());
    // Skip jarring background flash on 1s rapid polling
    if (ageMs < 2000 && feed === 'LIVE') return;
    setPulse(true);
    const t = setTimeout(() => setPulse(false), 1200);
    return () => clearTimeout(t);
  }, [updatedAt, reduced, feed]);

  return (
    <div
      className={cn(
        'flex flex-wrap items-center gap-x-3 gap-y-0.5 border-b border-hairline/50 bg-void/40 px-4 py-1 font-mono text-2xs uppercase tracking-ribbon',
        pulse && 'animate-ribbon-pulse',
      )}
    >
      <span className={cn('flex items-center gap-1.5 font-semibold', FEED_COLOR[feed])}>
        <span
          className={cn(
            'inline-block h-1.5 w-1.5 rounded-full bg-current',
            feed === 'LIVE' && !reduced && 'animate-pulse',
          )}
          aria-hidden
        />
        FEED:{feed}
      </span>
      {updatedAt && <span className="text-mute">{formatUpdAge(updatedAt, now, feed)}</span>}
      {confidence != null && (
        <span className="text-mute">CONF {confidence.toFixed(2)}</span>
      )}
      {extra?.map((e) => (
        <span key={e} className="text-mute">
          {e}
        </span>
      ))}
    </div>
  );
}
