import { cn } from '@/lib/cn';

/**
 * Shared micro-elements for the Control Room dashboard: a signed trend delta with
 * a direction arrow, and a status dot. Kept tiny and colocated so every
 * command-deck card reads with one consistent visual grammar.
 */
export function Trend({
  delta,
  suffix = '',
  /** When true, a negative delta is the *good* direction (e.g. response time). */
  invert = false,
  className,
}: {
  delta: number;
  suffix?: string;
  invert?: boolean;
  className?: string;
}) {
  const up = delta > 0;
  const flat = delta === 0;
  const good = flat ? false : invert ? !up : up;
  const color = flat ? 'text-mute' : good ? 'text-tier-optimal' : 'text-tier-crisis';
  const arrow = flat ? '→' : up ? '▲' : '▼';
  return (
    <span className={cn('inline-flex items-center gap-0.5 font-mono text-2xs tabular-nums', color, className)}>
      <span aria-hidden>{arrow}</span>
      {Math.abs(delta)}
      {suffix}
    </span>
  );
}

const DOT_COLOR = {
  optimal: 'bg-tier-optimal',
  friction: 'bg-tier-friction',
  disruption: 'bg-tier-disruption',
  crisis: 'bg-tier-crisis',
} as const;

export function StatusDot({
  tone,
  pulse = false,
  className,
}: {
  tone: keyof typeof DOT_COLOR;
  pulse?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn('inline-block h-2 w-2 rounded-full', DOT_COLOR[tone], pulse && 'animate-pulse', className)}
      aria-hidden
    />
  );
}
