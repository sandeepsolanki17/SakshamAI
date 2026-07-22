import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

type Variant = 'primary' | 'ghost' | 'outline' | 'danger';
type Size = 'sm' | 'md';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  children: ReactNode;
}

const VARIANTS: Record<Variant, string> = {
  primary:
    'bg-signal/15 text-signal border border-signal/50 hover:bg-signal/25 hover:border-signal',
  ghost: 'text-mute hover:text-ink hover:bg-elevated border border-transparent',
  outline: 'text-ink border border-hairline hover:border-mute hover:bg-elevated',
  danger:
    'bg-tier-crisis/15 text-tier-crisis border border-tier-crisis/50 hover:bg-tier-crisis/25',
};

const SIZES: Record<Size, string> = {
  sm: 'text-2xs px-2.5 py-1.5',
  md: 'text-xs px-3.5 py-2',
};

export function Button({
  variant = 'outline',
  size = 'md',
  className,
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-sm font-mono uppercase tracking-wider transition-colors disabled:cursor-not-allowed disabled:opacity-40',
        VARIANTS[variant],
        SIZES[size],
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
