import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { StatusRibbon, type RibbonProps } from './StatusRibbon';

interface PanelProps {
  /** Eyebrow label shown on the panel header. */
  title?: string;
  /** Optional right-aligned header content (controls, counts). */
  action?: ReactNode;
  /** Live status ribbon config; omit to hide. */
  ribbon?: RibbonProps;
  /** Accent the reticle corners (e.g. active/selected panels). */
  accent?: boolean;
  className?: string;
  bodyClassName?: string;
  children: ReactNode;
}

/**
 * The signature reticle-framed instrument panel: HUD corner brackets, an optional
 * live status ribbon, and a titled header. Used everywhere instead of plain cards.
 */
export function Panel({
  title,
  action,
  ribbon,
  accent = false,
  className,
  bodyClassName,
  children,
}: PanelProps) {
  return (
    <section
      className={cn(
        'relative rounded-sm border bg-surface/80 shadow-e1 backdrop-blur-sm',
        accent ? 'border-signal/40 shadow-glow' : 'border-hairline',
        className,
      )}
    >
      <Reticle accent={accent} />
      {ribbon && <StatusRibbon {...ribbon} />}
      {(title || action) && (
        <header className="flex items-center justify-between gap-3 border-b border-hairline/70 px-4 py-2.5">
          {title && <h2 className="eyebrow text-mute">{title}</h2>}
          {action && <div className="flex items-center gap-2">{action}</div>}
        </header>
      )}
      <div className={cn('p-4', bodyClassName)}>{children}</div>
    </section>
  );
}

/** Four HUD corner brackets drawn with borders. */
function Reticle({ accent }: { accent: boolean }) {
  const color = accent ? 'border-signal/70' : 'border-mute/40';
  const base = 'pointer-events-none absolute h-2.5 w-2.5';
  return (
    <>
      <span className={cn(base, color, 'left-0 top-0 border-l border-t')} aria-hidden />
      <span className={cn(base, color, 'right-0 top-0 border-r border-t')} aria-hidden />
      <span className={cn(base, color, 'bottom-0 left-0 border-b border-l')} aria-hidden />
      <span className={cn(base, color, 'bottom-0 right-0 border-b border-r')} aria-hidden />
    </>
  );
}
