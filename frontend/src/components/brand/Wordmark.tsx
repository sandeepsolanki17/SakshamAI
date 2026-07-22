import { cn } from '@/lib/cn';
import { Mark } from './Mark';

/**
 * The सक्षम AI signature: "सक्षम" in a stylish Devanagari display (Rozha One)
 * immediately followed by "AI" in the Latin tactical display (Sarpanch).
 */
export function Wordmark({
  size = 'md',
  withMark = true,
  withTagline = false,
  className,
}: {
  size?: 'sm' | 'md' | 'lg';
  withMark?: boolean;
  withTagline?: boolean;
  className?: string;
}) {
  const scale = size === 'lg' ? 'text-2xl' : size === 'sm' ? 'text-base' : 'text-lg';
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      {withMark && <Mark size={size === 'lg' ? 38 : size === 'sm' ? 24 : 28} />}
      <span className="leading-none">
        <span className="inline-flex items-baseline gap-1.5">
          <span
            className={cn('font-deva font-normal leading-none text-ink', scale)}
            lang="hi"
            aria-label="Saksham"
          >
            सक्षम
          </span>
          <span className={cn('font-display font-bold leading-none tracking-tight text-beacon', scale)}>
            AI
          </span>
        </span>
        {withTagline && (
          <span className="mt-0.5 block font-mono text-[10px] uppercase tracking-ribbon text-haze">
            National Energy Security Command
          </span>
        )}
      </span>
    </span>
  );
}
