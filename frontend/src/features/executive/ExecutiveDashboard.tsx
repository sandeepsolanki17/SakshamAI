import { useMemo, useState } from 'react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, YAxis } from 'recharts';
import { Page, PageHeader } from '@/components/layout/PageHeader';
import { Panel } from '@/components/ui/Panel';
import { StatTile } from '@/components/ui/StatTile';
import { DataState } from '@/components/ui/states';
import { ThreadTimeline } from '@/components/workflow/ThreadTimeline';
import { useCorridorRisks, usePrices, useSpr } from '@/hooks/queries';
import { cssColor, tierColorKey, tierForScore } from '@/lib/riskTiers';
import { fmtDate, fmtDateTime } from '@/lib/format';
import { cn } from '@/lib/cn';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { useChartTokens, tooltipStyle } from '@/lib/chartTokens';
import { useAlertStore } from '@/store/alertStore';
import { useWorkflowStore } from '@/workflow/workflowStore';
import { STAGE_LABEL, type WorkflowThread } from '@/workflow/types';
import { buildDossier, type RecommendedAction } from '@/features/operator/command/intel';
import { corridorById } from '@/mocks/data/corridors';

/**
 * Executive Decision Room.
 *
 * Not a dashboard — a decision surface. The executive walks in, sees the
 * national posture (top rail), any live emergency events in progress, the queue of decisions
 * waiting on them (left), the AI-authored dossier with reasoning + tradeoffs +
 * proposed directive for the selected thread (centre), and the multi-role
 * audit trail (right). One action turns the dossier into a signed
 * directive with priority, window and expected outcome.
 */
export function ExecutiveDashboard() {
  const risks = useCorridorRisks();
  const spr = useSpr();
  const prices = usePrices();
  const reduced = useReducedMotion();
  const t = useChartTokens();

  const alerts = useAlertStore((s) => s.alerts);
  const activeAlerts = useMemo(() => alerts.filter((a) => !a.resolved).length, [alerts]);

  // Live Incident / Emergency Event Detection
  const liveEmergency = useMemo(() => {
    const criticalAlert = alerts.find((a) => !a.resolved && a.severity === 'critical');
    const warningAlert = alerts.find((a) => !a.resolved && a.severity === 'warning');
    const highRiskCorridor = risks.data?.find((r) => r.hazardScore >= 55);

    if (criticalAlert) {
      return {
        type: 'critical' as const,
        title: criticalAlert.title,
        body: criticalAlert.body,
        corridorId: criticalAlert.corridorId,
        facility: criticalAlert.facility ?? 'Strategic Corridor',
        time: criticalAlert.createdAt,
        action: criticalAlert.recommendedAction ?? 'Issue reroute directive to compatible alternative refineries.',
      };
    }
    if (highRiskCorridor) {
      return {
        type: 'warning' as const,
        title: `${highRiskCorridor.name} Risk Elevation`,
        body: `Fused hazard score at ${highRiskCorridor.hazardScore}/100 (${highRiskCorridor.riskTier.replace('_', ' ')}). ${highRiskCorridor.vesselsAffected} active vessels reporting anomalies.`,
        corridorId: highRiskCorridor.corridorId,
        facility: highRiskCorridor.name,
        time: new Date().toISOString(),
        action: 'Stage compatible crude alternates and pre-clear reroute directives.',
      };
    }
    if (warningAlert) {
      return {
        type: 'warning' as const,
        title: warningAlert.title,
        body: warningAlert.body,
        corridorId: warningAlert.corridorId,
        facility: warningAlert.facility ?? 'Corridor Watch',
        time: warningAlert.createdAt,
        action: warningAlert.recommendedAction ?? 'Monitor vessel speed drop vectors.',
      };
    }
    return null;
  }, [alerts, risks.data]);

  const threads = useWorkflowStore((s) => s.threads);
  const approve = useWorkflowStore((s) => s.approve);
  const reject = useWorkflowStore((s) => s.reject);

  const awaiting = useMemo(
    () => threads.filter((th) => th.stage === 'findings_submitted'),
    [threads],
  );
  const inFlight = useMemo(
    () => threads.filter((th) => th.stage === 'approved' || th.stage === 'executing'),
    [threads],
  );
  const decided = useMemo(
    () =>
      threads
        .filter((th) => th.events.some((e) => e.stage === 'approved' || e.stage === 'rejected'))
        .sort((a, b) => (b.events.at(-1)?.at ?? '').localeCompare(a.events.at(-1)?.at ?? '')),
    [threads],
  );

  const [selectedId, setSelectedId] = useState<string | undefined>(
    () => awaiting[0]?.id ?? threads[0]?.id,
  );
  const selected =
    threads.find((th) => th.id === selectedId) ?? awaiting[0] ?? threads[0];

  const resilience = risks.data?.length
    ? Math.round(risks.data.reduce((a, b) => a + b.hazardScore, 0) / risks.data.length)
    : 0;

  const priceSeries = (prices.data ?? []).slice(-90).map((p) => ({ t: p.t, brent: p.brent }));

  return (
    <Page>
      <PageHeader
        eyebrow="Office of the Chairman · Decision Room"
        title="Executive Decision & Directive Workspace"
      />

      {/* ---------------- National posture strip ---------------- */}
      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatTile
          label="National Resilience"
          value={resilience}
          suffix="/ 100"
          accent={cssColor(`--c-tier-${tierColorKey(tierForScore(resilience))}`)}
          hint={tierForScore(resilience).replace('_', ' ')}
        />
        <StatTile
          label="Decisions Awaiting"
          value={awaiting.length}
          hint={awaiting.length ? 'action required' : 'inbox clear'}
          accent={awaiting.length ? cssColor('--c-tier-friction') : undefined}
        />
        <StatTile label="Directives In Flight" value={inFlight.length} hint="executing / approved" />
        <StatTile
          label="Reserve Cover"
          value={spr.data?.daysCover ?? 0}
          decimals={1}
          suffix="d"
          hint={`target ${spr.data?.targetDays ?? 12}d`}
        />
        <StatTile label="Active Alerts" value={activeAlerts} hint="unresolved" />
      </div>

      {/* ---------------- Live Emergency / Incident Showcase Banner ---------------- */}
      {liveEmergency ? (
        <div
          className={cn(
            'mb-4 flex flex-wrap items-center justify-between gap-3 rounded-sm border px-4 py-3 shadow-panel backdrop-blur transition-all',
            liveEmergency.type === 'critical'
              ? 'border-tier-crisis/70 bg-tier-crisis/10 text-ink'
              : 'border-tier-friction/70 bg-tier-friction/10 text-ink',
          )}
        >
          <div className="flex items-start gap-3">
            <span
              className={cn(
                'mt-1 flex h-2.5 w-2.5 shrink-0 rounded-full animate-ping',
                liveEmergency.type === 'critical' ? 'bg-tier-crisis' : 'bg-tier-friction',
              )}
            />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={cn(
                    'font-mono text-2xs font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-sm',
                    liveEmergency.type === 'critical' ? 'bg-tier-crisis text-abyss' : 'bg-tier-friction text-abyss',
                  )}
                >
                  ⚡ LIVE EVENT IN PROGRESS · {liveEmergency.type.toUpperCase()}
                </span>
                <h3 className="font-display text-sm font-bold text-ink">{liveEmergency.title}</h3>
                <span className="font-mono text-2xs text-mute">({liveEmergency.facility})</span>
              </div>
              <p className="mt-1 text-2xs text-haze leading-snug">{liveEmergency.body}</p>
              {liveEmergency.action && (
                <p className="mt-1 font-mono text-[10px] text-signal font-medium">
                  💡 Executive Advisory: {liveEmergency.action}
                </p>
              )}
            </div>
          </div>
        </div>
      ) : (
        <div className="mb-4 flex items-center justify-between rounded-sm border border-tier-optimal/30 bg-tier-optimal/5 px-4 py-2 font-mono text-2xs text-tier-optimal">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-tier-optimal animate-pulse" />
            <span className="font-semibold uppercase tracking-wider">
              🟢 National Posture Optimal — All Corridors Operating Within Safe Thresholds
            </span>
          </div>
          <span className="text-mute text-[10px] uppercase">Live Surveillance Active</span>
        </div>
      )}

      {/* ---------------- Three-column decision workspace ---------------- */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        {/* Queue */}
        <div className="xl:col-span-3">
          <Panel
            title="Decision Queue"
            ribbon={{ feed: 'LIVE', updatedAt: new Date().toISOString() }}
            bodyClassName="p-0"
          >
            <ul className="max-h-[560px] overflow-y-auto" aria-label="Threads awaiting executive decision">
              {awaiting.length === 0 && (
                <li className="p-4 font-mono text-2xs text-mute">
                  No decisions awaiting the executive. In-flight and recent items remain below.
                </li>
              )}
              {[...awaiting, ...inFlight, ...decided.slice(0, 5)].map((th) => (
                <li key={th.id}>
                  <QueueRow
                    thread={th}
                    active={selected?.id === th.id}
                    onSelect={() => setSelectedId(th.id)}
                  />
                </li>
              ))}
            </ul>
          </Panel>
        </div>

        {/* Dossier + AI reasoning + Directive */}
        <div className="xl:col-span-6 space-y-4">
          {selected ? (
            <DecisionDossier
              thread={selected}
              onApprove={(note) => approve(selected.id, note)}
              onReject={(note) => reject(selected.id, note)}
            />
          ) : (
            <Panel title="Dossier">
              <p className="font-mono text-2xs text-mute">Select an item from the Decision Queue.</p>
            </Panel>
          )}
        </div>

        {/* Collaboration lane + audit trail */}
        <div className="xl:col-span-3 space-y-4">
          <Panel title="Collaboration Lane">
            {selected ? <CollaborationLane thread={selected} /> : null}
          </Panel>
          <Panel title="Audit Trail">
            {selected ? (
              <ThreadTimeline events={selected.events} />
            ) : (
              <p className="font-mono text-2xs text-mute">No thread selected.</p>
            )}
          </Panel>
        </div>
      </div>

      {/* ---------------- Trend + recent decisions ---------------- */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Panel
          title="Brent Crude · 90-day trend"
          ribbon={{ feed: 'LIVE', updatedAt: prices.dataUpdatedAt ? new Date(prices.dataUpdatedAt).toISOString() : undefined }}
          className="lg:col-span-2"
        >
          <DataState
            isLoading={prices.isLoading}
            isError={prices.isError}
            data={priceSeries}
            onRetry={() => prices.refetch()}
            isEmpty={(d) => d.length === 0}
          >
            {(data) => (
              <div className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data} margin={{ top: 8, right: 12, bottom: 0, left: -18 }}>
                    <defs>
                      <linearGradient id="execBrent" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={t.role.analytics} stopOpacity={0.5} />
                        <stop offset="100%" stopColor={t.role.analytics} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <YAxis domain={['dataMin - 3', 'dataMax + 3']} width={40} tick={{ fill: t.haze, fontSize: 10, fontFamily: 'IBM Plex Mono' }} axisLine={false} tickLine={false} />
                    <Tooltip
                      contentStyle={tooltipStyle()}
                      labelFormatter={(v) => fmtDate(v as string)}
                      formatter={(v: number) => [`$${v.toFixed(2)}`, 'Brent']}
                    />
                    <Area type="monotone" dataKey="brent" stroke={t.role.analytics} strokeWidth={1.5} fill="url(#execBrent)" isAnimationActive={!reduced} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            )}
          </DataState>
        </Panel>

        <Panel title="Recent Directives">
          {decided.length === 0 ? (
            <p className="font-mono text-2xs text-mute">No executive decisions recorded in this session.</p>
          ) : (
            <ul className="space-y-3">
              {decided.slice(0, 6).map((th) => {
                const outcome = th.events
                  .filter((e) => e.stage === 'approved' || e.stage === 'rejected')
                  .at(-1);
                if (!outcome) return null;
                const approved = outcome.stage === 'approved';
                return (
                  <li key={th.id} className="border-l-2 pl-3" style={{ borderColor: cssColor(approved ? '--c-tier-optimal' : '--c-tier-crisis') }}>
                    <p className="text-2xs text-ink">{th.incident}</p>
                    <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wider text-mute">
                      {approved ? 'Approved' : 'Rejected'} · {outcome.actor} · {fmtDateTime(outcome.at)}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>
    </Page>
  );
}

/* ------------------------------------------------------------ */
/* Queue row                                                     */
/* ------------------------------------------------------------ */

function QueueRow({
  thread,
  active,
  onSelect,
}: {
  thread: WorkflowThread;
  active: boolean;
  onSelect: () => void;
}) {
  const tone =
    thread.priority === 'critical'
      ? '--c-tier-crisis'
      : thread.priority === 'high'
      ? '--c-tier-friction'
      : '--c-tier-optimal';
  const awaiting = thread.stage === 'findings_submitted';
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={active}
      className={cn(
        'block w-full border-b border-hairline/60 px-4 py-3 text-left transition-colors',
        active ? 'bg-signal/[0.06]' : 'hover:bg-surface',
      )}
    >
      <div className="flex items-center gap-2">
        <span
          className="h-2 w-2 rounded-full"
          style={{ background: cssColor(tone) }}
          aria-hidden
        />
        <span className="font-mono text-[10px] uppercase tracking-wider text-mute">
          {thread.priority} · {STAGE_LABEL[thread.stage]}
        </span>
        {awaiting && (
          <span className="ml-auto rounded-sm border border-signal/40 bg-signal/10 px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-wider text-signal">
            Action
          </span>
        )}
      </div>
      <p className="mt-1 text-2xs leading-snug text-ink">{thread.incident}</p>
      <p className="mt-1 font-mono text-[10px] tracking-wide text-mute">
        Confidence {thread.confidence}% · {corridorById(thread.corridorId ?? '')?.name ?? '—'}
      </p>
    </button>
  );
}

/* ------------------------------------------------------------ */
/* Decision dossier — AI reasoning + directive                   */
/* ------------------------------------------------------------ */

function DecisionDossier({
  thread,
  onApprove,
  onReject,
}: {
  thread: WorkflowThread;
  onApprove: (note?: string) => void;
  onReject: (note?: string) => void;
}) {
  const dossier = useMemo(() => buildDossier(thread), [thread]);
  const awaiting = thread.stage === 'findings_submitted';
  const primary = dossier.actions[0];
  const corridor = corridorById(thread.corridorId ?? '');
  const [note, setNote] = useState('');

  return (
    <>
      <Panel
        title="AI Assessment"
        ribbon={{ feed: 'LIVE', updatedAt: thread.createdAt }}
        accent={awaiting}
      >
        <p className="text-sm leading-relaxed text-ink">{thread.incident}</p>
        <p className="mt-2 text-xs leading-relaxed text-haze">{dossier.assessment}</p>

        <div className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-3">
          {dossier.impact.map((m) => (
            <div key={m.label} className="rounded-sm border border-hairline bg-surface/60 px-3 py-2">
              <p className="font-mono text-[10px] uppercase tracking-wider text-mute">{m.label}</p>
              <p
                className={cn(
                  'mt-0.5 font-mono text-sm tabular-nums',
                  m.tone === 'crit' && 'text-[color:var(--c-tier-crisis)]',
                  m.tone === 'warn' && 'text-[color:var(--c-tier-friction)]',
                  (!m.tone || m.tone === 'neutral') && 'text-ink',
                )}
              >
                {m.value}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-4">
          <p className="eyebrow text-mute">Causal Chain</p>
          <ol className="mt-2 space-y-1.5">
            {dossier.chain.map((n, i) => (
              <li key={i} className="flex gap-2.5 text-2xs">
                <span className="mt-0.5 font-mono text-[10px] text-mute tabular-nums">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <div>
                  <p className="text-ink">{n.label}</p>
                  <p className="text-haze">{n.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </Panel>

      <Panel title="Proposed Directive" accent={awaiting}>
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-sm border border-signal/40 bg-signal/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-signal">
            {primary.priority.toUpperCase()}
          </span>
          <span className="font-mono text-[10px] uppercase tracking-wider text-mute">
            Confidence: {primary.confidence}
          </span>
          <span className="font-mono text-[10px] uppercase tracking-wider text-mute">
            · Region: {corridor?.name ?? 'National'}
          </span>
          <span className="font-mono text-[10px] uppercase tracking-wider text-mute">
            · Window: T+0 → T+48h
          </span>
        </div>

        <p className="mt-3 text-sm text-ink">{primary.title}</p>

        <dl className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
          <DirectiveField label="Objective">{primary.title}</DirectiveField>
          <DirectiveField label="Expected Outcome">{primary.outcome}</DirectiveField>
          <DirectiveField label="Operational Tradeoff">{primary.tradeoff}</DirectiveField>
          <DirectiveField label="Next 6h">{dossier.next6h}</DirectiveField>
        </dl>

        {dossier.actions.length > 1 && (
          <div className="mt-4">
            <p className="eyebrow text-mute">Alternative Actions</p>
            <ul className="mt-2 space-y-2">
              {dossier.actions.slice(1).map((a) => (
                <AltAction key={a.title} action={a} />
              ))}
            </ul>
          </div>
        )}

        {awaiting ? (
          <div className="mt-5 border-t border-hairline/70 pt-4">
            <label htmlFor="exec-note" className="eyebrow text-mute">
              Executive note (optional)
            </label>
            <textarea
              id="exec-note"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              rows={2}
              className="mt-1.5 w-full resize-none rounded-sm border border-hairline bg-surface/60 p-2 font-mono text-2xs text-ink placeholder:text-mute focus:border-signal focus:outline-none"
              placeholder="Rationale, caveats, or handoff instruction — attached to the audit trail."
            />
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onApprove(note || 'Approved as recommended');
                  setNote('');
                }}
                className="rounded-sm bg-beacon px-4 py-2 font-mono text-2xs font-bold uppercase tracking-wider text-abyss transition-colors hover:bg-beacon-hi focus:outline-none focus-visible:ring-2 focus-visible:ring-signal"
              >
                Issue Directive
              </button>
              <button
                type="button"
                onClick={() => {
                  onReject(note || 'Rejected — see note');
                  setNote('');
                }}
                className="rounded-sm border border-hairline px-4 py-2 font-mono text-2xs uppercase tracking-wider text-ink hover:border-[color:var(--c-tier-crisis)] hover:text-[color:var(--c-tier-crisis)] focus:outline-none focus-visible:ring-2 focus-visible:ring-signal"
              >
                Reject
              </button>
              <p className="font-mono text-[10px] uppercase tracking-wider text-mute">
                Signed by executive on issue · logged to audit trail
              </p>
            </div>
          </div>
        ) : (
          <p className="mt-4 font-mono text-[10px] uppercase tracking-wider text-mute">
            Read-only · this thread is currently at stage “{STAGE_LABEL[thread.stage]}”.
          </p>
        )}
      </Panel>
    </>
  );
}

function DirectiveField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="rounded-sm border border-hairline/70 bg-surface/60 p-3">
      <dt className="eyebrow text-mute">{label}</dt>
      <dd className="mt-1 text-2xs leading-relaxed text-ink">{children}</dd>
    </div>
  );
}

function AltAction({ action }: { action: RecommendedAction }) {
  return (
    <li className="flex gap-2.5 border-l border-hairline pl-3">
      <span className="font-mono text-[10px] uppercase tracking-wider text-mute">
        {action.priority.toUpperCase()}
      </span>
      <div className="min-w-0">
        <p className="text-2xs text-ink">{action.title}</p>
        <p className="mt-0.5 text-[11px] text-haze">
          Outcome — {action.outcome}. Tradeoff — {action.tradeoff}.
        </p>
      </div>
    </li>
  );
}

/* ------------------------------------------------------------ */
/* Collaboration lane                                            */
/* ------------------------------------------------------------ */

const LANE_STEPS = [
  { key: 'operator', label: 'Operator', stages: ['detected', 'assessment_requested'] as const },
  { key: 'analyst', label: 'Analyst Review', stages: ['under_analysis', 'findings_submitted'] as const },
  { key: 'ai', label: 'AI Assessment', stages: ['under_analysis', 'findings_submitted'] as const },
  { key: 'executive', label: 'Executive', stages: ['approved', 'rejected'] as const },
  { key: 'directive', label: 'Directive Issued', stages: ['approved'] as const },
  { key: 'status', label: 'Operational Status', stages: ['executing', 'resolved'] as const },
];

function CollaborationLane({ thread }: { thread: WorkflowThread }) {
  const stagesReached = new Set(thread.events.map((e) => e.stage));
  return (
    <ol className="space-y-2" aria-label="Multi-role workflow">
      {LANE_STEPS.map((step) => {
        const reached = step.stages.some((s) => stagesReached.has(s));
        const current = step.stages.includes(thread.stage as never);
        const evt = [...thread.events].reverse().find((e) => step.stages.includes(e.stage as never));
        return (
          <li key={step.key} className="flex gap-2.5">
            <span
              className={cn(
                'mt-1 h-2 w-2 shrink-0 rounded-full',
                current ? 'bg-beacon shadow-glow' : reached ? 'bg-signal' : 'bg-rule-hi',
              )}
              aria-hidden
            />
            <div className="min-w-0">
              <p className={cn('font-mono text-2xs', reached ? 'text-ink' : 'text-mute')}>
                {step.label}
              </p>
              <p className="font-mono text-[10px] tracking-wide text-mute">
                {evt ? `${evt.actor} · ${fmtDateTime(evt.at)}` : 'Pending'}
                {step.key === 'ai' && reached && ` · ${thread.confidence}% conf.`}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
