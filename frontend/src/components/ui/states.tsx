import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Button } from './Button';
import { SkeletonLines } from './Skeleton';

export function EmptyState({
  title = 'No data',
  message,
  icon,
  className,
}: {
  title?: string;
  message?: string;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-2 rounded-sm border border-dashed border-hairline px-6 py-10 text-center',
        className,
      )}
    >
      <div className="text-mute/70" aria-hidden>
        {icon ?? <span className="font-mono text-2xl">∅</span>}
      </div>
      <p className="font-display text-sm text-ink">{title}</p>
      {message && <p className="max-w-xs text-xs text-mute">{message}</p>}
    </div>
  );
}

export function ErrorState({
  message = 'Could not load this feed.',
  onRetry,
  className,
}: {
  message?: string;
  onRetry?: () => void;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-sm border border-tier-crisis/30 bg-tier-crisis/5 px-6 py-10 text-center',
        className,
      )}
    >
      <span className="font-mono text-2xl text-tier-crisis" aria-hidden>
        ⚠
      </span>
      <div>
        <p className="font-display text-sm text-ink">Feed unavailable</p>
        <p className="mt-1 max-w-xs text-xs text-mute">{message}</p>
      </div>
      {onRetry && (
        <Button variant="danger" size="sm" onClick={onRetry}>
          Retry
        </Button>
      )}
    </div>
  );
}

interface DataStateProps<T> {
  isLoading: boolean;
  isError: boolean;
  data: T | undefined;
  onRetry?: () => void;
  /** Treat data as empty when this returns true. */
  isEmpty?: (data: T) => boolean;
  loading?: ReactNode;
  empty?: ReactNode;
  errorMessage?: string;
  children: (data: T) => ReactNode;
}

/**
 * Uniform loading / error-with-retry / empty / success rendering. Every data view
 * routes through this so no screen can silently blank or crash on missing data.
 */
export function DataState<T>({
  isLoading,
  isError,
  data,
  onRetry,
  isEmpty,
  loading,
  empty,
  errorMessage,
  children,
}: DataStateProps<T>) {
  if (isLoading && data === undefined) {
    return <>{loading ?? <SkeletonLines rows={4} />}</>;
  }
  if (isError && data === undefined) {
    return <ErrorState message={errorMessage} onRetry={onRetry} />;
  }
  if (data === undefined) {
    return <>{empty ?? <EmptyState />}</>;
  }
  if (isEmpty?.(data)) {
    return <>{empty ?? <EmptyState />}</>;
  }
  return <>{children(data)}</>;
}
