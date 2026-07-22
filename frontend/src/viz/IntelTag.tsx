import { cn } from '@/lib/cn';

/**
 * viz/IntelTag — the ONE telemetry readout used on every visualization
 * surface (Board hover, Globe selection, Heatmap composite, Landing hover).
 * Mono type, hairline rule, tier dot. Surfaces position it; it renders it.
 */
export function IntelTag({
  title,
  lines,
  tierColor,
  className,
}: {
  title: string;
  lines: Array<string | null | undefined>;
  /** Resolved CSS color for the status dot (from viz/palette). */
  tierColor?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'pointer-events-none max-w-[16rem] rounded-sm border border-rule bg-hull/92 px-2.5 py-1.5 backdrop-blur-sm',
        className,
      )}
    >
      <p className="flex items-center gap-1.5 font-display text-2xs font-bold text-ink">
        {tierColor && (
          <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: tierColor }} aria-hidden />
        )}
        <span className="truncate">{title}</span>
      </p>
      {lines.filter(Boolean).map((l) => (
        <p key={l as string} className="mt-0.5 truncate font-mono text-[10px] tracking-wide text-haze">
          {l}
        </p>
      ))}
    </div>
  );
}
