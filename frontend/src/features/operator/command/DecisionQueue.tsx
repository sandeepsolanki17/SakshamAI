import { useState } from 'react';
import { useAuthStore } from '@/store/authStore';
import { useWorkflowStore } from '@/workflow/workflowStore';
import { STAGE_LABEL, STAGE_OWNER, type WorkflowThread } from '@/workflow/types';
import { ThreadTimeline } from '@/components/workflow/ThreadTimeline';
import { cn } from '@/lib/cn';

/**
 * DECISION QUEUE — the hero surface of the Operator Command Center.
 * Priority-ranked workflow threads with the fields an operator triages by:
 * priority · incident · recommendation · confidence · assigned analyst ·
 * stage ETA · workflow stage · compact audit timeline.
 *
 * Actions are strictly operator-appropriate (STAGE_OWNER enforced):
 * acknowledge/investigate/request assessment/monitor/escalate. Approval
 * authority never appears here — threads awaiting decision render a
 * read-only "awaiting Executive decision" stage chip.
 */
export function DecisionQueue({
  onFocusThread,
}: {
  /** Focus the Board on the thread's corridor when a queue item is selected. */
  onFocusThread?: (thread: WorkflowThread) => void;
}) {
  const user = useAuthStore((s) => s.user);
  const threads = useWorkflowStore((s) => s.threads);
  const requestAssessment = useWorkflowStore((s) => s.requestAssessment);
  const resolve = useWorkflowStore((s) => s.resolve);
  const [openId, setOpenId] = useState<string | null>(null);

  const role = user?.role ?? 'control_room';
  const active = threads
    .filter((t) => t.stage !== 'resolved')
    .sort((a, b) => PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]);

  return (
    <section aria-label="Decision queue" className="flex min-h-0 flex-col">
      <header className="flex items-baseline justify-between border-b-2 border-rule-hi pb-2">
        <h2 className="font-display text-base font-bold uppercase tracking-wide text-ink">
          Decision queue
        </h2>
        <span className="font-mono text-2xs tabular-nums text-haze">
          {active.length} open · {threads.length - active.length} resolved
        </span>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {active.length === 0 ? (
          <p className="px-1 py-6 text-center font-mono text-2xs uppercase tracking-ribbon text-haze">
            Queue clear — no open threads
          </p>
        ) : (
          <ol className="divide-y divide-rule">
            {active.map((t) => (
              <QueueItem
                key={t.id}
                thread={t}
                isOperator={role === 'control_room'}
                open={openId === t.id}
                onToggle={() => {
                  setOpenId((cur) => (cur === t.id ? null : t.id));
                  onFocusThread?.(t);
                }}
                onRequestAssessment={() => requestAssessment(t.id)}
                onResolve={() => resolve(t.id)}
              />
            ))}
          </ol>
        )}
      </div>
    </section>
  );
}

const PRIORITY_RANK = { critical: 0, high: 1, routine: 2 } as const;

const PRIORITY_STYLE: Record<WorkflowThread['priority'], { chip: string; label: string }> = {
  critical: { chip: 'border-tier-crisis/50 text-tier-crisis', label: 'Critical' },
  high: { chip: 'border-tier-disruption/50 text-tier-disruption', label: 'High' },
  routine: { chip: 'border-rule-hi text-haze', label: 'Routine' },
};

function QueueItem({
  thread: t,
  isOperator,
  open,
  onToggle,
  onRequestAssessment,
  onResolve,
}: {
  thread: WorkflowThread;
  isOperator: boolean;
  open: boolean;
  onToggle: () => void;
  onRequestAssessment: () => void;
  onResolve: () => void;
}) {
  const pr = PRIORITY_STYLE[t.priority];
  const ownedByOperator = STAGE_OWNER[t.stage] === 'control_room';

  return (
    <li>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className={cn(
          'w-full px-1 py-3 text-left transition-colors duration-150',
          'hover:bg-hull focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-beacon',
          open && 'bg-hull',
        )}
      >
        {/* Row 1: priority chip · incident · confidence */}
        <div className="flex items-start gap-2.5">
          <span
            className={cn(
              'mt-0.5 shrink-0 rounded-sm border px-1.5 py-px font-mono text-[10px] uppercase tracking-wider',
              pr.chip,
            )}
          >
            {pr.label}
          </span>
          <p className="min-w-0 flex-1 font-display text-sm font-bold leading-snug text-ink">
            {t.incident}
          </p>
          <span className="shrink-0 font-mono text-2xs tabular-nums text-beacon" title="Model confidence (simulated)">
            {t.confidence}%
          </span>
        </div>

        {/* Row 2: recommendation */}
        <p className="mt-1.5 line-clamp-2 pl-[3.35rem] text-2xs leading-snug text-haze">
          {t.recommendation}
        </p>

        {/* Row 3: stage · analyst · ETA */}
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 pl-[3.35rem]">
          <StageChip thread={t} />
          {t.assignedAnalyst && (
            <span className="font-mono text-[10px] uppercase tracking-wider text-haze">
              {t.assignedAnalyst}
            </span>
          )}
          {t.stageEta && t.stage !== 'resolved' && (
            <span className="font-mono text-[10px] tabular-nums uppercase tracking-wider text-haze">
              ETA {etaIn(t.stageEta)}
            </span>
          )}
        </div>
      </button>

      {/* Expanded: impact, reasoning, compact timeline, operator actions */}
      {open && (
        <div className="border-t border-rule/60 bg-hull px-1 pb-3 pl-[3.6rem] pr-3 pt-2.5">
          <dl className="space-y-1.5">
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-ribbon text-haze">Impact</dt>
              <dd className="text-2xs leading-snug text-ink">{t.impact}</dd>
            </div>
            <div>
              <dt className="font-mono text-[10px] uppercase tracking-ribbon text-haze">Basis</dt>
              <dd className="text-2xs leading-snug text-haze">{t.reasoning}</dd>
            </div>
          </dl>

          <ThreadTimeline events={t.events} compact className="mt-2.5" />

          {isOperator && (
            <div className="mt-3 flex flex-wrap gap-2">
              {t.stage === 'detected' && (
                <>
                  <QueueAction primary onClick={onRequestAssessment}>
                    Request assessment
                  </QueueAction>
                  <QueueAction onClick={onToggle}>Acknowledge</QueueAction>
                </>
              )}
              {t.stage === 'rejected' && (
                <>
                  <QueueAction primary onClick={onRequestAssessment}>
                    Re-request assessment
                  </QueueAction>
                  <QueueAction onClick={onResolve}>Stand down</QueueAction>
                </>
              )}
              {(t.stage === 'assessment_requested' ||
                t.stage === 'under_analysis' ||
                t.stage === 'findings_submitted' ||
                t.stage === 'approved') && (
                <p className="font-mono text-[10px] uppercase tracking-wider text-haze">
                  Monitoring — with {roleName(t)}
                </p>
              )}
              {t.stage === 'executing' && (
                <QueueAction primary onClick={onResolve}>
                  Confirm resolved
                </QueueAction>
              )}
            </div>
          )}
          {!ownedByOperator && t.stage === 'findings_submitted' && (
            <p className="mt-1.5 font-mono text-[10px] uppercase tracking-wider text-tier-friction">
              Awaiting Executive decision
            </p>
          )}
        </div>
      )}
    </li>
  );
}

function StageChip({ thread: t }: { thread: WorkflowThread }) {
  const tone =
    t.stage === 'findings_submitted'
      ? 'border-tier-friction/50 text-tier-friction'
      : t.stage === 'executing' || t.stage === 'approved'
        ? 'border-tier-optimal/50 text-tier-optimal'
        : 'border-beacon/40 text-beacon';
  return (
    <span className={cn('rounded-sm border px-1.5 py-px font-mono text-[10px] uppercase tracking-wider', tone)}>
      {STAGE_LABEL[t.stage]}
    </span>
  );
}

function QueueAction({
  children,
  onClick,
  primary = false,
}: {
  children: React.ReactNode;
  onClick: () => void;
  primary?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'rounded-sm border px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider transition-colors duration-150',
        'focus-visible:outline focus-visible:outline-2 focus-visible:outline-beacon',
        primary
          ? 'border-beacon/60 bg-beacon/15 text-beacon hover:bg-beacon/25'
          : 'border-rule-hi text-haze hover:border-beacon hover:text-beacon',
      )}
    >
      {children}
    </button>
  );
}

function roleName(t: WorkflowThread): string {
  switch (STAGE_OWNER[t.stage]) {
    case 'policy_analyst':
      return t.assignedAnalyst ?? 'Analysis';
    case 'executive':
      return 'Executive';
    case 'logistics':
      return 'Logistics';
    default:
      return 'Operations';
  }
}

function etaIn(iso: string): string {
  const mins = Math.round((new Date(iso).getTime() - Date.now()) / 60_000);
  if (mins <= 0) return 'due';
  if (mins < 60) return `${mins}m`;
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}
