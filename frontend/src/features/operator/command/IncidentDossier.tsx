import { useMemo } from 'react';
import { useWorkflowStore } from '@/workflow/workflowStore';
import type { WorkflowThread } from '@/workflow/types';
import { buildDossier, type CausalNode, type Confidence, type RecommendedAction } from './intel';
import { cn } from '@/lib/cn';

/**
 * INCIDENT DOSSIER — the right-hand decision surface. Answers, in order:
 * Why did it happen? (causal chain) · What's affected? (impact) ·
 * What should we do? (recommended actions with priority/confidence/
 * outcome/tradeoff) · What just changed? (what-changed).
 *
 * Renders an empty state when no incident is selected so the workspace
 * has a clear affordance to pick one from the timeline.
 */
export function IncidentDossier({
  thread,
  onReplay,
  onResolve,
}: {
  thread: WorkflowThread | null;
  onReplay: () => void;
  onResolve: () => void;
}) {
  const requestAssessment = useWorkflowStore((s) => s.requestAssessment);
  const dossier = useMemo(() => (thread ? buildDossier(thread) : null), [thread]);

  if (!thread || !dossier) {
    return (
      <section aria-label="Incident dossier" className="flex min-h-0 flex-col p-4">
        <div className="my-auto rounded-sm border border-dashed border-rule bg-abyss/40 p-6 text-center">
          <p className="eyebrow text-mute">Decision support</p>
          <p className="mt-2 font-display text-sm font-bold text-ink">Select an incident</p>
          <p className="mt-1 text-2xs leading-snug text-haze">
            Choose a thread from the timeline to see its causal chain,
            impact propagation, and recommended actions.
          </p>
        </div>
      </section>
    );
  }

  return (
    <section aria-label={`Dossier — ${thread.incident}`} className="flex min-h-0 flex-col">
      <header className="border-b border-rule-hi px-4 py-2.5">
        <p className="eyebrow">Incident dossier</p>
        <h2 className="mt-0.5 line-clamp-2 font-display text-sm font-bold leading-snug text-ink">
          {thread.incident}
        </h2>
        <div className="mt-1.5 flex items-center gap-3">
          <ConfidencePill value={dossier.confidence} />
          <span className="font-mono text-[10px] uppercase tracking-wider text-haze">
            {thread.confidence}% model confidence
          </span>
        </div>
      </header>

      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-3">
        <Block title="Causal chain" caption="How this event propagates">
          <CausalChain chain={dossier.chain} />
        </Block>

        <Block title="Impact propagation" caption="Assets, corridors, and cover shift">
          <div className="grid grid-cols-2 gap-1.5">
            {dossier.impact.map((m) => (
              <ImpactTile key={m.label} label={m.label} value={m.value} tone={m.tone} />
            ))}
          </div>
        </Block>

        <Block title="Recommended actions" caption="Priority · confidence · trade-off">
          <ul className="space-y-2">
            {dossier.actions.map((a) => (
              <ActionCard key={a.title} action={a} />
            ))}
          </ul>
        </Block>

        <Block title="What changed" caption="Since the previous operational snapshot">
          <ul className="space-y-1.5">
            {dossier.whatChanged.length === 0 && (
              <li className="font-mono text-[10px] uppercase tracking-wider text-mute">
                No material changes in the last snapshot.
              </li>
            )}
            {dossier.whatChanged.map((c, i) => (
              <li key={i} className="flex items-start gap-2">
                <DeltaArrow delta={c.delta} />
                <div className="min-w-0 flex-1">
                  <p className="text-2xs leading-snug text-ink">{c.text}</p>
                  <p className="font-mono text-[10px] uppercase tracking-wider text-mute">
                    {c.minsAgo}m ago
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </Block>
      </div>

      {/* Operator actions — footer */}
      <footer className="flex items-center gap-2 border-t border-rule px-4 py-2.5">
        <button
          type="button"
          onClick={onReplay}
          className="rounded-sm border border-rule-hi px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-haze transition-colors hover:border-beacon hover:text-beacon focus-visible:outline focus-visible:outline-2 focus-visible:outline-beacon"
        >
          ▶ Replay
        </button>
        {thread.stage === 'detected' && (
          <button
            type="button"
            onClick={() => requestAssessment(thread.id)}
            className="rounded-sm border border-beacon/60 bg-beacon/15 px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-beacon transition-colors hover:bg-beacon/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-beacon"
          >
            Request assessment
          </button>
        )}
        {thread.stage === 'executing' && (
          <button
            type="button"
            onClick={onResolve}
            className="rounded-sm border border-tier-optimal/60 bg-tier-optimal/15 px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-tier-optimal transition-colors hover:bg-tier-optimal/25 focus-visible:outline focus-visible:outline-2 focus-visible:outline-tier-optimal"
          >
            Confirm resolved
          </button>
        )}
        <span className="ml-auto font-mono text-[10px] uppercase tracking-wider text-mute">
          {thread.assignedAnalyst ? `Owner · ${thread.assignedAnalyst}` : 'Unassigned'}
        </span>
      </footer>
    </section>
  );
}

function Block({
  title,
  caption,
  children,
}: {
  title: string;
  caption: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <h3 className="font-display text-2xs font-bold uppercase tracking-wide text-ink">{title}</h3>
        <span className="font-mono text-[10px] uppercase tracking-wider text-mute">{caption}</span>
      </div>
      {children}
    </div>
  );
}

const KIND_META: Record<CausalNode['kind'], { dot: string; ring: string; label: string }> = {
  trigger: { dot: 'bg-tier-crisis', ring: 'ring-tier-crisis/40', label: 'Trigger' },
  infra: { dot: 'bg-tier-disruption', ring: 'ring-tier-disruption/40', label: 'Infra' },
  logistics: { dot: 'bg-beacon', ring: 'ring-beacon/40', label: 'Logistics' },
  market: { dot: 'bg-tier-friction', ring: 'ring-tier-friction/40', label: 'Market' },
  national: { dot: 'bg-tier-optimal', ring: 'ring-tier-optimal/40', label: 'National' },
};

function CausalChain({ chain }: { chain: CausalNode[] }) {
  return (
    <ol className="relative space-y-2 pl-4">
      <span aria-hidden className="absolute bottom-2 left-[7px] top-2 w-px bg-rule" />
      {chain.map((n, i) => {
        const m = KIND_META[n.kind];
        return (
          <li key={i} className="relative">
            <span
              aria-hidden
              className={cn(
                'absolute -left-4 top-1 h-3 w-3 rounded-full ring-2',
                m.dot,
                m.ring,
              )}
            />
            <div className="rounded-sm border border-rule bg-abyss/50 px-2.5 py-1.5">
              <div className="flex items-baseline justify-between gap-2">
                <p className="font-display text-2xs font-semibold text-ink">{n.label}</p>
                <span className="font-mono text-[10px] uppercase tracking-wider text-mute">{m.label}</span>
              </div>
              <p className="mt-0.5 text-2xs leading-snug text-haze">{n.detail}</p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function ImpactTile({
  label,
  value,
  tone = 'neutral',
}: {
  label: string;
  value: string;
  tone?: 'neutral' | 'warn' | 'crit';
}) {
  const toneCls =
    tone === 'crit' ? 'text-tier-crisis' : tone === 'warn' ? 'text-tier-friction' : 'text-ink';
  return (
    <div className="rounded-sm border border-rule bg-abyss/50 px-2.5 py-2">
      <p className="eyebrow">{label}</p>
      <p className={cn('mt-0.5 font-mono text-sm font-semibold tabular-nums', toneCls)}>{value}</p>
    </div>
  );
}

const PRIO_META: Record<RecommendedAction['priority'], { label: string; cls: string; bar: string }> = {
  p1: { label: 'P1', cls: 'text-tier-crisis', bar: 'bg-tier-crisis' },
  p2: { label: 'P2', cls: 'text-tier-disruption', bar: 'bg-tier-disruption' },
  p3: { label: 'P3', cls: 'text-tier-friction', bar: 'bg-tier-friction' },
};

function ActionCard({ action: a }: { action: RecommendedAction }) {
  const pm = PRIO_META[a.priority];
  return (
    <li className="flex gap-2 rounded-sm border border-rule bg-abyss/50 p-2">
      <span className={cn('w-0.5 shrink-0 rounded-full', pm.bar)} aria-hidden />
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2">
          <span className={cn('font-mono text-[10px] font-bold uppercase tracking-wider', pm.cls)}>
            {pm.label}
          </span>
          <ConfidencePill value={a.confidence} compact />
        </div>
        <p className="mt-1 font-display text-2xs font-semibold leading-snug text-ink">{a.title}</p>
        <dl className="mt-1.5 space-y-0.5">
          <div className="flex gap-1.5">
            <dt className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-mute">Outcome</dt>
            <dd className="text-2xs leading-snug text-haze">{a.outcome}</dd>
          </div>
          <div className="flex gap-1.5">
            <dt className="shrink-0 font-mono text-[10px] uppercase tracking-wider text-mute">Trade-off</dt>
            <dd className="text-2xs leading-snug text-haze">{a.tradeoff}</dd>
          </div>
        </dl>
      </div>
    </li>
  );
}

const CONF_PILL: Record<Confidence, { label: string; cls: string }> = {
  high: { label: 'High conf.', cls: 'border-tier-optimal/50 text-tier-optimal' },
  medium: { label: 'Med. conf.', cls: 'border-tier-friction/50 text-tier-friction' },
  low: { label: 'Low conf.', cls: 'border-tier-disruption/50 text-tier-disruption' },
};

export function ConfidencePill({ value, compact = false }: { value: Confidence; compact?: boolean }) {
  const m = CONF_PILL[value];
  return (
    <span
      className={cn(
        'rounded-sm border font-mono uppercase tracking-wider',
        compact ? 'px-1.5 py-px text-[9px]' : 'px-2 py-0.5 text-[10px]',
        m.cls,
      )}
    >
      {m.label}
    </span>
  );
}

function DeltaArrow({ delta }: { delta: 'up' | 'down' | 'flat' }) {
  const meta =
    delta === 'up'
      ? { glyph: '▲', cls: 'text-tier-crisis' }
      : delta === 'down'
        ? { glyph: '▼', cls: 'text-tier-optimal' }
        : { glyph: '■', cls: 'text-mute' };
  return (
    <span
      className={cn(
        'mt-0.5 shrink-0 font-mono text-[10px]',
        meta.cls,
      )}
      aria-hidden
    >
      {meta.glyph}
    </span>
  );
}
