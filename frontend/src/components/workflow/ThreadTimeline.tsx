import { STAGE_LABEL, type ThreadEvent } from '@/workflow/types';
import { cn } from '@/lib/cn';

/**
 * ThreadTimeline — the audit trail of a workflow thread.
 *
 * `compact` renders the single-line strip used inside Decision Queue items:
 *   09:14 Detected → 09:18 Assessment requested → 09:21 Under analysis
 * The expanded variant (default) renders a vertical who-did-what-when list;
 * it completes its full multi-role treatment at the workflow-UI checkpoint.
 */
export function ThreadTimeline({
  events,
  compact = false,
  className,
}: {
  events: ThreadEvent[];
  compact?: boolean;
  className?: string;
}) {
  if (events.length === 0) return null;

  if (compact) {
    return (
      <ol className={cn('flex flex-wrap items-center gap-x-1.5 gap-y-0.5', className)} aria-label="Thread history">
        {events.map((e, i) => (
          <li key={`${e.stage}-${e.at}`} className="flex items-center gap-1.5 font-mono text-[10px] tracking-wide">
            {i > 0 && <span className="text-rule-hi" aria-hidden>→</span>}
            <span className="tabular-nums text-haze">{hhmm(e.at)}</span>
            <span className={cn(i === events.length - 1 ? 'text-ink' : 'text-haze')}>
              {STAGE_LABEL[e.stage]}
            </span>
          </li>
        ))}
      </ol>
    );
  }

  return (
    <ol className={cn('space-y-2', className)} aria-label="Thread history">
      {events.map((e, i) => (
        <li key={`${e.stage}-${e.at}`} className="flex gap-2.5">
          <div className="flex flex-col items-center">
            <span
              className={cn(
                'mt-1 h-1.5 w-1.5 shrink-0 rounded-full',
                i === events.length - 1 ? 'bg-beacon' : 'bg-rule-hi',
              )}
              aria-hidden
            />
            {i < events.length - 1 && <span className="w-px flex-1 bg-rule" aria-hidden />}
          </div>
          <div className="min-w-0 pb-1">
            <p className="font-mono text-2xs text-ink">
              {STAGE_LABEL[e.stage]}
              <span className="ml-2 tabular-nums text-haze">{hhmm(e.at)}</span>
            </p>
            <p className="font-mono text-[10px] uppercase tracking-wider text-haze">{e.actor}</p>
            {e.note && <p className="mt-0.5 text-2xs leading-snug text-haze">{e.note}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}

function hhmm(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false });
}
