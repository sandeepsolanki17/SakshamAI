import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { CountUp } from './CountUp';

interface StatTileProps {
  label: string;
  value: number;
  suffix?: string;
  decimals?: number;
  hint?: string;
  accent?: string; // css color
  className?: string;
  children?: ReactNode;
}

/** Supporting metric tile (not a hero) — mono value with count-up. */
export function StatTile({
  label,
  value,
  suffix,
  decimals = 0,
  hint,
  accent,
  className,
}: StatTileProps) {
  return (
    <div className={cn('rounded-sm border border-hairline bg-surface/70 p-3.5', className)}>
      <p className="eyebrow">{label}</p>
      <div className="mt-1.5 flex items-baseline gap-1">
        <span
          className="display-expanded font-mono text-2xl leading-none tabular-nums text-ink"
          style={accent ? { color: accent } : undefined}
        >
          <CountUp value={value} decimals={decimals} />
        </span>
        {suffix && <span className="font-mono text-2xs text-mute">{suffix}</span>}
      </div>
      {hint && <p className="mt-1 font-mono text-2xs text-mute">{hint}</p>}
    </div>
  );
}
