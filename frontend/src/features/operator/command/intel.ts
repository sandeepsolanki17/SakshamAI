import type { WorkflowThread } from '@/workflow/types';

/**
 * intel.ts — decision-support derivations for the Operator workspace.
 * Deterministic per thread id so the operator sees a stable dossier
 * (causal chain, impact bullets, recommended actions, what-changed)
 * without touching data contracts. All figures simulated.
 */

export type Confidence = 'high' | 'medium' | 'low';

export interface CausalNode {
  label: string;
  detail: string;
  /** Node kind drives the icon tone in the chain view. */
  kind: 'trigger' | 'infra' | 'logistics' | 'market' | 'national';
}

export interface RecommendedAction {
  priority: 'p1' | 'p2' | 'p3';
  title: string;
  outcome: string;
  tradeoff: string;
  confidence: Confidence;
}

export interface ImpactMetric {
  label: string;
  value: string;
  tone?: 'neutral' | 'warn' | 'crit';
}

export interface ChangeItem {
  minsAgo: number;
  text: string;
  delta: 'up' | 'down' | 'flat';
}

export interface Dossier {
  chain: CausalNode[];
  impact: ImpactMetric[];
  actions: RecommendedAction[];
  whatChanged: ChangeItem[];
  next6h: string;
  assessment: string;
  confidence: Confidence;
}

export function confidenceBand(n: number): Confidence {
  if (n >= 85) return 'high';
  if (n >= 70) return 'medium';
  return 'low';
}

const CHAINS: Record<string, CausalNode[]> = {
  'wf-101': [
    { label: 'Hormuz constriction', detail: 'Coordinated VLCC speed drop across 4 tracked hulls', kind: 'trigger' },
    { label: 'Basra liftings held', detail: '2 laden VLCCs holding 26nm off Larak Island', kind: 'infra' },
    { label: 'Jamnagar cover erodes', detail: 'Refinery crude cover projected −2.1 days by T+48h', kind: 'infra' },
    { label: 'Cape reroute activated', detail: 'Diverts add 14–18d transit; charter market tightens', kind: 'logistics' },
    { label: 'MS/HSD price pressure', detail: 'Northern belt exposure if reroute persists past 96h', kind: 'market' },
  ],
  'wf-102': [
    { label: 'Red Sea war-risk spike', detail: 'Underwriter premia stepped +18% intraday', kind: 'trigger' },
    { label: 'Suezmax holds', detail: '2 in-transit liftings paused pending settlement', kind: 'infra' },
    { label: 'Vadinar arrival slip', detail: '−36h to −52h arrival window on nominated cargoes', kind: 'logistics' },
    { label: 'Freight index ripple', detail: 'WS Baltic +9 points across VLCC/Suezmax segments', kind: 'market' },
  ],
  'wf-103': [
    { label: 'Malacca congestion', detail: 'Eastbound queue depth +11 vessels vs 30d baseline', kind: 'trigger' },
    { label: 'Paradip berth clash', detail: 'Three carriers converging on same window', kind: 'infra' },
    { label: 'Demurrage exposure', detail: '~9h/vessel at current queue trajectory', kind: 'logistics' },
    { label: 'Product cover neutral', detail: 'No downstream fuel cover impact anticipated', kind: 'national' },
  ],
};

const IMPACT: Record<string, ImpactMetric[]> = {
  'wf-101': [
    { label: 'Corridors', value: 'Hormuz', tone: 'crit' },
    { label: 'Refineries', value: '2 exposed', tone: 'warn' },
    { label: 'Vessels', value: '4 laden VLCC', tone: 'warn' },
    { label: 'Cover shift', value: '−2.1d', tone: 'crit' },
    { label: 'Duration est.', value: '30–48h' },
    { label: 'Confidence', value: '92%' },
  ],
  'wf-102': [
    { label: 'Corridors', value: 'Red Sea', tone: 'warn' },
    { label: 'Refineries', value: '1 exposed', tone: 'warn' },
    { label: 'Vessels', value: '2 Suezmax' },
    { label: 'Freight Δ', value: '+18%', tone: 'warn' },
    { label: 'Duration est.', value: '36–52h' },
    { label: 'Confidence', value: '84%' },
  ],
  'wf-103': [
    { label: 'Corridors', value: 'Malacca' },
    { label: 'Refineries', value: '0 exposed' },
    { label: 'Vessels', value: '3 product' },
    { label: 'Demurrage', value: '~9h/hull' },
    { label: 'Duration est.', value: '4–6h' },
    { label: 'Confidence', value: '77%' },
  ],
};

const ACTIONS: Record<string, RecommendedAction[]> = {
  'wf-101': [
    {
      priority: 'p1',
      title: 'Divert Basra–Jamnagar liftings via Cape reroute',
      outcome: 'Restores lifting cadence within 14–18d; removes chokepoint exposure',
      tradeoff: '+$1.6M freight uplift per hull; charter cover to be re-secured',
      confidence: 'high',
    },
    {
      priority: 'p2',
      title: 'Release 1.4 mmbbl from strategic reserve',
      outcome: 'Bridges Jamnagar cover through the reroute window',
      tradeoff: 'Reduces SPR days-cover by 0.9d; formal drawdown authority required',
      confidence: 'medium',
    },
    {
      priority: 'p3',
      title: 'Elevate AIS + optical fusion to 15-minute cadence',
      outcome: 'Earlier detection of deviations for follow-on hulls',
      tradeoff: 'Higher analyst load; no operational cost',
      confidence: 'high',
    },
  ],
  'wf-102': [
    {
      priority: 'p1',
      title: 'Hold Sidi Kerir–Vadinar nominations 48h',
      outcome: 'Avoids locking premium; preserves optionality',
      tradeoff: 'Vadinar arrival window slips 36–52h; downstream sequencing to be nudged',
      confidence: 'high',
    },
    {
      priority: 'p2',
      title: 'Pre-clear alternate Basrah Med grade cover',
      outcome: 'Redundant cargo cover if premium fails to settle',
      tradeoff: 'Commitment fee on optional charter',
      confidence: 'medium',
    },
    {
      priority: 'p3',
      title: 'Brief Executive on premium curve at 06:00 IST',
      outcome: 'Keeps decision authority ahead of settlement window',
      tradeoff: 'None material',
      confidence: 'high',
    },
  ],
  'wf-103': [
    {
      priority: 'p1',
      title: 'Re-sequence Dumai–Paradip arrivals to off-peak berths',
      outcome: 'Removes ~9h demurrage per carrier',
      tradeoff: 'Minor terminal handling re-plan; no cost impact',
      confidence: 'high',
    },
    {
      priority: 'p2',
      title: 'Coordinate with port authority on eastbound queue',
      outcome: 'Faster clearance if congestion persists past 12h',
      tradeoff: 'Diplomatic bandwidth only',
      confidence: 'medium',
    },
  ],
};

const NEXT6H: Record<string, string> = {
  'wf-101':
    'Cape reroute decision window closes T+3h. If unsigned, cover erosion moves from projected to realized. Executive brief scheduled at T+2h.',
  'wf-102':
    'War-risk premium expected to settle within 41h based on Feb comparable. Hold recommendation remains active; re-evaluate at premium open.',
  'wf-103':
    'Berth re-sequencing executing; Paradip clearance projected within 4h. No further escalation expected.',
};

const ASSESSMENT: Record<string, string> = {
  'wf-101':
    'Historical pattern match to 3 comparable Hormuz constriction events. Cover erosion is the binding constraint, not freight cost. Cape reroute is the highest-confidence path to restoring lifting cadence.',
  'wf-102':
    'Premium curve mirrors February window that self-corrected in 41h. Best posture is a 48h hold to avoid locking a transient premium into a firm charter obligation.',
  'wf-103':
    'Congestion is berth-scheduling in origin, not corridor risk. Off-peak re-sequencing removes exposure at zero cost.',
};

/** Fallback chain when a thread has no bespoke intel. */
function defaultChain(t: WorkflowThread): CausalNode[] {
  return [
    { label: t.incident, detail: 'Triggering signal detected on the network', kind: 'trigger' },
    { label: 'Corridor exposure', detail: t.reasoning, kind: 'infra' },
    { label: 'Logistics response', detail: t.recommendation, kind: 'logistics' },
    { label: 'National impact', detail: t.impact, kind: 'national' },
  ];
}

export function buildDossier(thread: WorkflowThread): Dossier {
  const chain = CHAINS[thread.id] ?? defaultChain(thread);
  const impact = IMPACT[thread.id] ?? [
    { label: 'Confidence', value: `${thread.confidence}%` },
    { label: 'Priority', value: thread.priority.toUpperCase(), tone: thread.priority === 'critical' ? 'crit' : thread.priority === 'high' ? 'warn' : 'neutral' },
    { label: 'Stage', value: thread.stage.replace(/_/g, ' ') },
  ];
  const actions = ACTIONS[thread.id] ?? [
    {
      priority: 'p1',
      title: thread.recommendation,
      outcome: thread.impact,
      tradeoff: 'To be assessed with policy analyst',
      confidence: confidenceBand(thread.confidence),
    },
  ];
  const whatChanged = buildWhatChanged(thread);
  return {
    chain,
    impact,
    actions,
    whatChanged,
    next6h: NEXT6H[thread.id] ?? 'Continue monitoring; no scheduled decision points in the next 6 hours.',
    assessment: ASSESSMENT[thread.id] ?? thread.reasoning,
    confidence: confidenceBand(thread.confidence),
  };
}

function buildWhatChanged(t: WorkflowThread): ChangeItem[] {
  // Fold the last two audit events + a synthetic vitals note into the strip.
  const evts = t.events.slice(-2).map((e) => ({
    minsAgo: Math.max(1, Math.round((Date.now() - new Date(e.at).getTime()) / 60_000)),
    text: `${prettyStage(e.stage)} — ${e.actor}${e.note ? ` · ${e.note}` : ''}`,
    delta: 'flat' as const,
  }));
  const vitals: ChangeItem[] = (() => {
    switch (t.id) {
      case 'wf-101':
        return [
          { minsAgo: 8, text: 'Jamnagar cover projection shifted 12.4d → 10.3d', delta: 'down' },
          { minsAgo: 22, text: 'AIS deviation cluster grew from 3 → 4 hulls', delta: 'up' },
        ];
      case 'wf-102':
        return [
          { minsAgo: 14, text: 'War-risk premium stepped +4pts in last hour', delta: 'up' },
          { minsAgo: 40, text: 'Suezmax hold count moved 1 → 2', delta: 'up' },
        ];
      case 'wf-103':
        return [
          { minsAgo: 6, text: 'Paradip queue depth reduced 11 → 8 vessels', delta: 'down' },
        ];
      default:
        return [];
    }
  })();
  return [...vitals, ...evts].sort((a, b) => a.minsAgo - b.minsAgo);
}

function prettyStage(s: string): string {
  return s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

/** Global posture summary for the SITREP strip — one-liner. */
export function buildSituationLine(open: number, critical: number, corridorsElevated: number): string {
  if (critical > 0) {
    return `${critical} critical thread${critical > 1 ? 's' : ''} active · ${corridorsElevated} corridor${corridorsElevated === 1 ? '' : 's'} elevated · ${open} open in queue.`;
  }
  if (corridorsElevated > 0) {
    return `${corridorsElevated} corridor${corridorsElevated === 1 ? '' : 's'} elevated · ${open} thread${open === 1 ? '' : 's'} under management · no critical exposure.`;
  }
  return `Posture nominal · ${open} routine thread${open === 1 ? '' : 's'} in queue.`;
}
