import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

/**
 * Magic-UI-style marquee — a seamless horizontal ticker for the alert ribbon.
 * Duplicates children so the loop is gapless. Paused under reduced motion (the
 * global reduced-motion rule freezes the animation).
 */
export function Marquee({
  children,
  className,
  pauseOnHover = true,
}: {
  children: ReactNode;
  className?: string;
  pauseOnHover?: boolean;
}) {
  return (
    <div className={cn('group flex overflow-hidden', className)} role="marquee">
      <div
        className={cn(
          'flex shrink-0 animate-marquee items-center gap-8',
          pauseOnHover && 'group-hover:[animation-play-state:paused]',
        )}
      >
        {children}
        <span aria-hidden className="flex items-center gap-8">
          {children}
        </span>
      </div>
    </div>
  );
}
