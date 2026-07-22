import { useEffect, useState } from 'react';
import { useCorridorRisks } from '@/hooks/queries';
import { useWorkflowStore } from '@/workflow/workflowStore';
import { buildSituationLine, confidenceBand, type Confidence } from './intel';
import { cn } from '@/lib/cn';

/**
 * SITREP STRIP — the operator's 3-second read at the top of the workspace.
 * Four rails: Situation (what) · Assessment (why) · Next 6h (what next) ·
 * Posture confidence (how sure). Reads like an operational SITREP, not a
 * KPI row; the numbers live in the VitalsBar below the workspace.
 */
export function SitrepStrip({
  selectedAssessment,
  selectedNext6h,
  selectedConfidence,
  selectedTitle,
}: {
  selectedTitle: string | null;
  selectedAssessment: string | null;
  selectedNext6h: string | null;
  selectedConfidence: Confidence | null;
}) {
  const risks = useCorridorRisks();
  const threads = useWorkflowStore((s) => s.threads);
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 30_000);
    return () => clearInterval(t);
  }, []);

  const open = threads.filter((t) => t.stage !== 'resolved');
  const critical = open.filter((t) => t.priority === 'critical').length;
  const corridorList = risks.data ?? [];
  const elevated = corridorList.filter(
    (r) => r.riskTier === 'significant_disruption' || r.riskTier === 'critical_crisis',
  );

  const situation = buildSituationLine(open.length, critical, elevated.length);
  const postureConfidence: Confidence =
    critical > 0 ? 'medium' : elevated.length > 0 ? 'medium' : 'high';

  const confidenceForCard: Confidence =
    selectedConfidence ??
    confidenceBand(Math.round(open.reduce((s, t) => s + t.confidence, 0) / Math.max(1, open.length)));

  return (
    <section
      aria-label="Operational SITREP"
      className="grid grid-cols-1 gap-2 rounded-sm border border-hairline bg-hull/60 p-2.5 shadow-e1 lg:grid-cols-[1.1fr_1.3fr_1.3fr_0.7fr]"
    >
      <Rail
        eyebrow="Situation"
        badge={
          <span className="flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider text-signal">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-signal" aria-hidden />
            Live · {now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false })} IST
          </span>
        }
        body={situation}
      />
      <Rail
        eyebrow="Assessment"
        badge={
          selectedTitle ? (
            <span className="truncate font-mono text-[10px] uppercase tracking-wider text-beacon">
              {selectedTitle}
            </span>
          ) : (
            <span className="font-mono text-[10px] uppercase tracking-wider text-mute">
              Portfolio view
            </span>
          )
        }
        body={
          selectedAssessment ??
          'Select an incident from the timeline to see the analyst’s current read on why it is happening and what it means.'
        }
      />
      <Rail
        eyebrow="Next 6 hours"
        badge={
          <span className="font-mono text-[10px] uppercase tracking-wider text-tier-friction">
            Decision window
          </span>
        }
        body={
          selectedNext6h ??
          'No incident selected — the workspace is in monitoring mode. Vitals refresh every 30 seconds.'
        }
      />
      <ConfidenceCard label="Posture confidence" value={selectedConfidence ?? postureConfidence} secondary={selectedConfidence ? 'For selected thread' : 'Aggregate posture'} for={confidenceForCard} />
    </section>
  );
}

function Rail({
  eyebrow,
  badge,
  body,
}: {
  eyebrow: string;
  badge: React.ReactNode;
  body: string;
}) {
  return (
    <div className="min-w-0 rounded-sm border border-rule bg-abyss/60 px-3 py-2">
      <div className="flex items-center justify-between gap-2">
        <p className="eyebrow">{eyebrow}</p>
        {badge}
      </div>
      <p className="mt-1 line-clamp-3 text-2xs leading-snug text-ink">{body}</p>
    </div>
  );
}

const CONF_META: Record<Confidence, { label: string; cls: string; bar: string }> = {
  high: { label: 'High confidence', cls: 'text-tier-optimal', bar: 'bg-tier-optimal' },
  medium: { label: 'Medium confidence', cls: 'text-tier-friction', bar: 'bg-tier-friction' },
  low: { label: 'Low confidence', cls: 'text-tier-disruption', bar: 'bg-tier-disruption' },
};

function ConfidenceCard({
  label,
  value,
  secondary,
}: {
  label: string;
  value: Confidence;
  secondary: string;
  for: Confidence;
}) {
  const m = CONF_META[value];
  const bars = value === 'high' ? 3 : value === 'medium' ? 2 : 1;
  return (
    <div className="rounded-sm border border-rule bg-abyss/60 px-3 py-2">
      <p className="eyebrow">{label}</p>
      <p className={cn('mt-1 font-display text-sm font-bold', m.cls)}>{m.label}</p>
      <div className="mt-1.5 flex items-end gap-1" aria-hidden>
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className={cn(
              'w-2 rounded-sm transition-colors',
              i < bars ? m.bar : 'bg-rule',
              i === 0 ? 'h-1.5' : i === 1 ? 'h-2.5' : 'h-3.5',
            )}
          />
        ))}
        <span className="ml-2 font-mono text-[10px] uppercase tracking-wider text-mute">{secondary}</span>
      </div>
    </div>
  );
}
