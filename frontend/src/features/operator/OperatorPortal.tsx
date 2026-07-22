import { useMemo, useState } from 'react';
import { IndiaNetworkMap } from './controlroom/IndiaNetworkMap';
import { HeatmapDrilldown, type DrilldownTarget } from './controlroom/HeatmapDrilldown';
import { VitalsBar } from './command/VitalsBar';
import { SitrepStrip } from './command/SitrepStrip';
import { IncidentTimeline } from './command/IncidentTimeline';
import { IncidentDossier } from './command/IncidentDossier';
import { useCorridorRisks } from '@/hooks/queries';
import { useWorkflowStore } from '@/workflow/workflowStore';
import { TierBadge } from '@/components/ui/TierBadge';
import { FACILITIES } from '@/mocks/data/facilities';
import { buildDossier } from './command/intel';

/**
 * OPERATOR COMMAND WORKSPACE — U4 redesign.
 *
 * Five operator questions, one screen:
 *   [What happened?]      Live incident timeline (left rail)
 *   [Why did it happen?]  Causal chain in the dossier (right rail)
 *   [What is changing?]   "What changed" block in the dossier
 *   [What happens next?]  Next 6 hours rail in the SITREP strip
 *   [What should I do?]   Recommended actions in the dossier
 *
 * The Board (existing SvgNetworkScene) stays the anchor. Selecting an
 * incident in the timeline focuses its corridor on the Board AND loads
 * the dossier + SITREP context — one selection, three surfaces.
 */
export function OperatorPortal() {
  const [drill, setDrill] = useState<DrilldownTarget | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replayOpen, setReplayOpen] = useState(false);

  const threads = useWorkflowStore((s) => s.threads);
  const resolve = useWorkflowStore((s) => s.resolve);
  const risks = useCorridorRisks();

  const selected = useMemo(
    () => threads.find((t) => t.id === selectedId) ?? null,
    [threads, selectedId],
  );
  const dossier = useMemo(() => (selected ? buildDossier(selected) : null), [selected]);
  const focusCorridor = selected?.corridorId ?? null;

  return (
    <div className="mx-auto flex h-full max-w-[120rem] flex-col gap-2.5 px-3 py-2.5">
      {/* SITREP — 3-second read at the top */}
      <SitrepStrip
        selectedTitle={selected?.incident ?? null}
        selectedAssessment={dossier?.assessment ?? null}
        selectedNext6h={dossier?.next6h ?? null}
        selectedConfidence={dossier?.confidence ?? null}
      />

      {/* WORKSPACE — timeline · board · dossier */}
      <div className="grid min-h-0 flex-1 grid-cols-1 gap-2.5 lg:grid-cols-12">
        {/* LEFT — Incident timeline */}
        <aside className="flex min-h-[22rem] min-w-0 flex-col overflow-hidden rounded-sm border border-hairline bg-hull/60 shadow-e1 lg:col-span-3">
          <IncidentTimeline selectedId={selectedId} onSelect={(t) => setSelectedId(t.id)} />
        </aside>

        {/* CENTER — The Board */}
        <section
          aria-label="National network board"
          className="relative flex min-h-[22rem] min-w-0 flex-col overflow-hidden rounded-sm border border-hairline bg-abyss shadow-e1 lg:col-span-6"
        >
          <div className="flex items-center justify-between border-b border-rule px-3 py-2">
            <h2 className="font-mono text-[10px] uppercase tracking-ribbon text-haze">
              National energy network · {FACILITIES.length} installations · live
            </h2>
            <div className="hidden items-center gap-2 xl:flex">
              {(risks.data ?? []).map((r) => (
                <span key={r.corridorId} className="flex items-center gap-1.5">
                  <span className="font-mono text-[10px] uppercase tracking-wider text-haze">
                    {r.name.replace(/^Strait of /, '')}
                  </span>
                  <TierBadge tier={r.riskTier} short />
                </span>
              ))}
            </div>
          </div>
          <div className="min-h-0 flex-1">
            <IndiaNetworkMap
              onDrill={(facility, origin) => setDrill({ facility, origin })}
              activeId={drill?.facility.id}
              focusCorridorId={focusCorridor}
            />
          </div>
          {selected && (
            <div className="pointer-events-none absolute bottom-2 left-2 right-2 flex items-center justify-between rounded-sm border border-beacon/40 bg-hull/85 px-3 py-1.5 shadow-e1 backdrop-blur">
              <span className="font-mono text-[10px] uppercase tracking-wider text-beacon">
                Focus · {selected.corridorId ?? 'network'}
              </span>
              <span className="truncate font-mono text-[10px] uppercase tracking-wider text-haze">
                {selected.incident}
              </span>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="pointer-events-auto rounded-sm border border-rule-hi px-2 py-0.5 font-mono text-[9px] uppercase tracking-wider text-haze transition-colors hover:border-beacon hover:text-beacon"
              >
                Clear focus
              </button>
            </div>
          )}
        </section>

        {/* RIGHT — Dossier */}
        <aside className="flex min-h-[22rem] min-w-0 flex-col overflow-hidden rounded-sm border border-hairline bg-hull/60 shadow-e1 lg:col-span-3">
          <IncidentDossier
            thread={selected}
            onReplay={() => setReplayOpen(true)}
            onResolve={() => {
              if (selected) resolve(selected.id);
            }}
          />
        </aside>
      </div>

      {/* VITALS — supporting evidence strip */}
      <VitalsBar />

      {/* Facility drill-down (unchanged) */}
      <HeatmapDrilldown target={drill} onClose={() => setDrill(null)} />

      {/* Replay panel — reuses existing audit trail as the timeline scrub */}
      {replayOpen && selected && (
        <ReplayPanel thread={selected} onClose={() => setReplayOpen(false)} />
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────
// Replay — professional review of how the incident unfolded. Reuses the
// thread's existing audit trail; does NOT rewrite the globe camera.
// ─────────────────────────────────────────────────────────────────────────

import { STAGE_LABEL, type WorkflowThread } from '@/workflow/types';

function ReplayPanel({ thread, onClose }: { thread: WorkflowThread; onClose: () => void }) {
  const [idx, setIdx] = useState(0);
  const events = thread.events;
  const first = new Date(events[0]?.at ?? thread.createdAt).getTime();
  const last = new Date(events[events.length - 1]?.at ?? thread.createdAt).getTime();
  const span = Math.max(1, last - first);
  const current = events[idx];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Replay — ${thread.incident}`}
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
    >
      <button
        aria-label="Close replay"
        onClick={onClose}
        className="absolute inset-0 bg-abyss/80 backdrop-blur-sm"
      />
      <div className="relative w-full max-w-2xl overflow-hidden rounded-md border border-signal/40 bg-hull shadow-glow">
        <header className="flex items-start justify-between gap-3 border-b border-hairline px-5 py-3.5">
          <div>
            <p className="eyebrow text-signal">Incident replay</p>
            <h2 className="mt-0.5 font-display text-lg font-bold text-ink">{thread.incident}</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="flex h-7 w-7 items-center justify-center rounded-sm border border-hairline text-mute transition-colors hover:border-signal hover:text-signal focus-visible:outline focus-visible:outline-2 focus-visible:outline-signal"
          >
            ✕
          </button>
        </header>

        <div className="p-5">
          {/* Scrub track */}
          <div className="relative h-10 rounded-sm border border-rule bg-abyss">
            {events.map((e, i) => {
              const pct = ((new Date(e.at).getTime() - first) / span) * 100;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => setIdx(i)}
                  aria-label={`Scrub to ${STAGE_LABEL[e.stage]}`}
                  className={cnLocal(
                    'absolute top-1 h-8 w-1.5 -translate-x-1/2 rounded-full transition-colors',
                    i === idx ? 'bg-beacon' : 'bg-rule-hi hover:bg-beacon/50',
                  )}
                  style={{ left: `${Math.min(99, Math.max(1, pct))}%` }}
                />
              );
            })}
            <div
              aria-hidden
              className="pointer-events-none absolute bottom-0 left-0 h-0.5 rounded-full bg-beacon/60"
              style={{ width: `${((idx + 0.5) / events.length) * 100}%` }}
            />
          </div>

          {/* Current frame */}
          {current && (
            <div className="mt-4 rounded-sm border border-rule bg-abyss/60 p-3">
              <div className="flex items-center justify-between gap-2">
                <p className="font-display text-2xs font-bold uppercase tracking-wide text-ink">
                  {STAGE_LABEL[current.stage]}
                </p>
                <span className="font-mono text-[10px] uppercase tracking-wider text-haze">
                  {new Date(current.at).toLocaleTimeString('en-GB', { hour12: false })} · {current.actor}
                </span>
              </div>
              {current.note && (
                <p className="mt-1 text-2xs leading-snug text-haze">{current.note}</p>
              )}
              <p className="mt-2 font-mono text-[10px] uppercase tracking-wider text-mute">
                Frame {idx + 1} of {events.length}
              </p>
            </div>
          )}

          <div className="mt-4 flex items-center justify-between">
            <button
              onClick={() => setIdx((i) => Math.max(0, i - 1))}
              disabled={idx === 0}
              className="rounded-sm border border-rule-hi px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-haze transition-colors hover:border-beacon hover:text-beacon disabled:opacity-40"
            >
              ◀ Prev
            </button>
            <p className="font-mono text-[10px] uppercase tracking-wider text-mute">
              Uses existing audit trail — network view remains authoritative
            </p>
            <button
              onClick={() => setIdx((i) => Math.min(events.length - 1, i + 1))}
              disabled={idx === events.length - 1}
              className="rounded-sm border border-rule-hi px-3 py-1.5 font-mono text-[10px] uppercase tracking-wider text-haze transition-colors hover:border-beacon hover:text-beacon disabled:opacity-40"
            >
              Next ▶
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Local cn to keep this file self-contained; identical semantics to lib/cn.
function cnLocal(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}
