import { useMemo } from 'react';
import { useWorkflowStore } from '@/workflow/workflowStore';
import { STAGE_LABEL, type WorkflowThread } from '@/workflow/types';
import { confidenceBand, type Confidence } from './intel';
import { cn } from '@/lib/cn';
import { fmtAgo } from '@/lib/format';

/**
 * INCIDENT TIMELINE — vertical decision-oriented stream.
 * Priority-ordered active threads with severity, confidence, corridor,
 * affected infrastructure, estimated impact, and the recommended next
 * action. Updates dynamically when genuine GDELT / AIS events occur,
 * remaining perfectly stable when no new events take place.
 */
export function IncidentTimeline({
  selectedId,
  onSelect,
}: {
  selectedId: string | null;
  onSelect: (t: WorkflowThread) => void;
}) {
  const threads = useWorkflowStore((s) => s.threads);
  const active = useMemo(
    () =>
      threads
        .filter((t) => t.stage !== 'resolved')
        .sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]),
    [threads],
  );
  const criticalCount = active.filter((t) => t.priority === 'critical').length;

  return (
    <section aria-label="Live incident timeline" className="flex min-h-0 flex-col">
      <header className="flex items-baseline justify-between border-b-2 border-rule-hi px-3 py-2">
        <div>
          <p className="eyebrow">Live incident timeline</p>
          <h2 className="font-display text-sm font-bold uppercase tracking-wide text-ink">
            {active.length} active · {criticalCount} critical
          </h2>
        </div>
        <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-signal font-semibold">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-signal" aria-hidden />
          Live Feed
        </span>
      </header>

      <ol className="min-h-0 flex-1 overflow-y-auto" role="listbox" aria-label="Incidents">
        {active.length === 0 && (
          <li className="p-8 text-center font-mono text-2xs uppercase tracking-ribbon text-haze">
            🟢 Queue clear — No active incident escalations in progress
          </li>
        )}
        {active.map((t) => (
          <IncidentRow key={t.id} thread={t} selected={t.id === selectedId} onSelect={() => onSelect(t)} />
        ))}
      </ol>
    </section>
  );
}

const PRIORITY_RANK = { critical: 0, high: 1, routine: 2 } as const;
const PRIORITY_META: Record<
  WorkflowThread['priority'],
  { label: string; bar: string; text: string }
> = {
  critical: { label: 'P1', bar: 'bg-tier-crisis', text: 'text-tier-crisis' },
  high: { label: 'P2', bar: 'bg-tier-disruption', text: 'text-tier-disruption' },
  routine: { label: 'P3', bar: 'bg-tier-friction', text: 'text-tier-friction' },
};

const CONF_DOT: Record<Confidence, string> = {
  high: 'bg-tier-optimal',
  medium: 'bg-tier-friction',
  low: 'bg-tier-disruption',
};

function IncidentRow({
  thread: t,
  selected,
  onSelect,
}: {
  thread: WorkflowThread;
  selected: boolean;
  onSelect: () => void;
}) {
  const pm = PRIORITY_META[t.priority];
  const conf = confidenceBand(t.confidence);
  const ageStr = fmtAgo(t.createdAt);

  return (
    <li
      role="option"
      aria-selected={selected}
      className={cn(
        'relative flex cursor-pointer gap-2.5 border-b border-rule px-3 py-3 transition-colors',
        selected ? 'bg-beacon/8' : 'hover:bg-hull/60',
      )}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect();
        }
      }}
      tabIndex={0}
    >
      {/* Left rail: priority stripe */}
      <div className="flex flex-col items-center pt-0.5">
        <span className={cn('h-full w-0.5 rounded-full', pm.bar)} aria-hidden />
      </div>
      {/* Body */}
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className={cn('font-mono text-[10px] font-bold uppercase tracking-wider', pm.text)}>
            {pm.label} · {t.priority}
          </span>
          <span className="font-mono text-[10px] uppercase tracking-wider text-mute">·</span>
          <span className="font-mono text-[10px] uppercase tracking-wider text-haze">{ageStr}</span>
          <span className="ml-auto flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-mute">
            <span className={cn('h-1.5 w-1.5 rounded-full', CONF_DOT[conf])} aria-hidden />
            {t.confidence}%
          </span>
        </div>
        <p className="mt-1 line-clamp-2 font-display text-sm font-semibold leading-snug text-ink">
          {t.incident}
        </p>
        <p className="mt-1 line-clamp-2 text-2xs leading-snug text-haze">
          <span className="font-mono uppercase tracking-wider text-mute">Recommend · </span>
          {t.recommendation}
        </p>
        <div className="mt-1.5 flex flex-wrap items-center gap-x-2.5 gap-y-1">
          <MetaChip label="Corridor" value={corridorLabel(t.corridorId)} />
          <MetaChip label="Stage" value={STAGE_LABEL[t.stage]} />
          {t.stageEta && t.stage !== 'resolved' && <MetaChip label="ETA" value={etaIn(t.stageEta)} />}
        </div>
      </div>
      {selected && (
        <span
          aria-hidden
          className="absolute inset-y-0 right-0 w-0.5 bg-beacon"
        />
      )}
    </li>
  );
}

function MetaChip({ label, value }: { label: string; value: string }) {
  return (
    <span className="font-mono text-[10px] uppercase tracking-wider text-mute">
      {label} <span className="text-ink">{value}</span>
    </span>
  );
}

function corridorLabel(id?: string): string {
  if (!id) return '—';
  return id.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function etaIn(iso: string): string {
  const mins = Math.round((new Date(iso).getTime() - Date.now()) / 60_000);
  if (mins <= 0) return 'due';
  if (mins < 60) return `${mins}m`;
  return `${Math.floor(mins / 60)}h${mins % 60 ? ` ${mins % 60}m` : ''}`;
}
