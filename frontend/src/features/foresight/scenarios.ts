/**
 * scenarios.ts — Advanced Intelligence (U6) datasets.
 *
 * All figures are deterministic, hand-authored, and modelled after realistic
 * Indian energy-security exposures (Hormuz, Red Sea, Malacca). Kept as static
 * data so the Foresight workspace remains pure presentation — no API surface,
 * no backend. Values are labelled "simulated" everywhere they surface in UI.
 */

export type OutlookRange = '24h' | '72h' | '7d';
export type ScenarioId = 'hormuz-open' | 'hormuz-disrupt' | 'red-sea-hot' | 'malacca-congest';

export interface ScenarioMetric {
  label: string;
  /** Higher is better unless invert=true (e.g. cost, delay). */
  invert?: boolean;
  a: number;
  b: number;
  unit?: string;
}

export interface Scenario {
  id: ScenarioId;
  name: string;
  narrative: string;
  posture: 'nominal' | 'elevated' | 'crisis';
  probability: number; // 0..100
}

export const SCENARIOS: Scenario[] = [
  {
    id: 'hormuz-open',
    name: 'Hormuz — Open, nominal freight',
    narrative:
      'Baseline VLCC cadence into Vadinar / Jamnagar. War-risk premium at seasonal average. No coordinated speed anomalies detected.',
    posture: 'nominal',
    probability: 62,
  },
  {
    id: 'hormuz-disrupt',
    name: 'Hormuz — 72h partial closure',
    narrative:
      '4 laden VLCC hold off Larak. Cape reroute activates for follow-on liftings; charter cover tightens; SPR drawdown pre-authorised.',
    posture: 'crisis',
    probability: 18,
  },
  {
    id: 'red-sea-hot',
    name: 'Red Sea — sustained war-risk',
    narrative:
      'Underwriter premia stepped +18% for 96h. Suezmax holds propagate to Vadinar arrival window; Med-basin substitution partial.',
    posture: 'elevated',
    probability: 27,
  },
  {
    id: 'malacca-congest',
    name: 'Malacca — 12h berth congestion',
    narrative:
      'Eastbound queue depth +11 vessels. Paradip re-sequencing removes demurrage exposure; no downstream fuel-cover impact.',
    posture: 'elevated',
    probability: 34,
  },
];

/** Comparison metrics keyed by scenario id — six axes the exec cares about. */
export const SCENARIO_METRICS: Record<ScenarioId, { resilience: number; refineryImpact: number; logisticsRecovery: number; importCover: number; freightUplift: number; recoveryHours: number }> = {
  'hormuz-open':      { resilience: 88, refineryImpact:  3, logisticsRecovery: 96, importCover: 12.6, freightUplift:  0.2, recoveryHours:  0 },
  'hormuz-disrupt':   { resilience: 44, refineryImpact: 62, logisticsRecovery: 41, importCover:  9.1, freightUplift: 34.0, recoveryHours: 96 },
  'red-sea-hot':      { resilience: 61, refineryImpact: 28, logisticsRecovery: 68, importCover: 11.2, freightUplift: 18.0, recoveryHours: 52 },
  'malacca-congest':  { resilience: 79, refineryImpact:  8, logisticsRecovery: 84, importCover: 12.1, freightUplift:  2.6, recoveryHours: 14 },
};

export function compareScenarios(a: ScenarioId, b: ScenarioId): ScenarioMetric[] {
  const A = SCENARIO_METRICS[a];
  const B = SCENARIO_METRICS[b];
  return [
    { label: 'National resilience',    a: A.resilience,        b: B.resilience,        unit: '/100' },
    { label: 'Refinery impact',        a: A.refineryImpact,    b: B.refineryImpact,    unit: '%',    invert: true },
    { label: 'Logistics recovery',     a: A.logisticsRecovery, b: B.logisticsRecovery, unit: '%' },
    { label: 'Import cover',           a: A.importCover,       b: B.importCover,       unit: 'd' },
    { label: 'Freight uplift',         a: A.freightUplift,     b: B.freightUplift,     unit: '%',    invert: true },
    { label: 'Recovery window',        a: A.recoveryHours,     b: B.recoveryHours,     unit: 'h',    invert: true },
  ];
}

/* ------------------------------------------------------------------ */
/* Strategic outlook                                                   */
/* ------------------------------------------------------------------ */

export interface OutlookBriefing {
  range: OutlookRange;
  headline: string;
  confidence: number; // 0..100
  posture: 'nominal' | 'elevated' | 'crisis';
  opportunities: string[];
  risks: string[];
  recommendations: string[];
  indicators: { label: string; value: string; delta: 'up' | 'down' | 'flat' }[];
}

export const OUTLOOK: Record<OutlookRange, OutlookBriefing> = {
  '24h': {
    range: '24h',
    headline:
      'Hormuz cadence holds; Red Sea premium expected to settle before Asia open. No decision points inside the window.',
    confidence: 86,
    posture: 'nominal',
    opportunities: [
      'Lock Med-basin substitution while war-risk premium is still discounted',
      'Advance Paradip berth re-sequencing before Malacca queue clears',
    ],
    risks: [
      'AIS deviation cluster (4 hulls) at Larak — one further hull tips to elevated',
      'Vadinar arrival window tight by 6h if Red Sea premium re-opens',
    ],
    recommendations: [
      'Hold Sidi Kerir–Vadinar nomination 24h; re-evaluate at premium open',
      'Keep SPR drawdown authorisation staged — no draw required',
    ],
    indicators: [
      { label: 'War-risk premium',   value: '+18%',   delta: 'up' },
      { label: 'Jamnagar cover',     value: '10.3 d', delta: 'down' },
      { label: 'AIS anomalies',      value: '4 hulls', delta: 'up' },
      { label: 'Freight index',      value: 'WS +9',  delta: 'up' },
    ],
  },
  '72h': {
    range: '72h',
    headline:
      'Coordinated Hormuz constriction is the binding scenario. Cape reroute decision window closes at T+3h; downstream cover erodes 2.1 d if unsigned.',
    confidence: 74,
    posture: 'elevated',
    opportunities: [
      'Charter cover still available at pre-spike rates for 36h',
      'Basrah Med grade cover pre-clearable at commitment-fee only',
    ],
    risks: [
      'Cover erosion moves from projected to realised without directive at T+3h',
      'Suezmax holds extend if Red Sea premium fails to settle',
      'Charter market tightens further if reroute persists past 96h',
    ],
    recommendations: [
      'Sign Cape reroute directive within the T+3h window',
      'Stage 1.4 mmbbl SPR draw authority; do not execute',
      'Brief Executive at 06:00 IST on premium curve',
    ],
    indicators: [
      { label: 'Corridors elevated', value: '2',       delta: 'up' },
      { label: 'Cover projection',   value: '-2.1 d',  delta: 'down' },
      { label: 'Charter uplift',     value: '+$1.6M/hull', delta: 'up' },
      { label: 'Decision window',    value: 'T+3h',    delta: 'flat' },
    ],
  },
  '7d': {
    range: '7d',
    headline:
      'National posture returns to nominal by day 5 under baseline actions. Compound scenario (Hormuz + Red Sea) is the residual risk; probability 11%.',
    confidence: 61,
    posture: 'nominal',
    opportunities: [
      'Reserve rebuild opportunity in days 4–7 at post-spike Brent',
      'Long-window charter cover attractive if Cape reroute activated',
    ],
    risks: [
      'Compound Hormuz + Red Sea disruption (11% probability, high impact)',
      'Northern belt MS/HSD price pressure if reroute persists past 96h',
      'Charter market lag: recovery to baseline expected day 6–8',
    ],
    recommendations: [
      'Pre-authorise reserve rebuild trigger at Brent < $82',
      'Refresh compound-scenario playbook by end of week',
      'Coordinate with port authorities on Malacca queue trajectory',
    ],
    indicators: [
      { label: 'Compound risk',      value: '11%',    delta: 'flat' },
      { label: 'Recovery by',        value: 'D+5',    delta: 'flat' },
      { label: 'Reserve target',     value: '12.0 d', delta: 'flat' },
      { label: 'Fleet under mgmt',   value: '187',    delta: 'flat' },
    ],
  },
};

/* ------------------------------------------------------------------ */
/* Risk forecast — confidence-banded series                            */
/* ------------------------------------------------------------------ */

export interface ForecastPoint {
  hour: number; // 0..168
  central: number;
  low: number;
  high: number;
  observed?: number; // present for hour <= 0
}

/** 24h observed + 168h projected corridor hazard, with 80% confidence band. */
export function buildHazardForecast(baseline: number, volatility: number): ForecastPoint[] {
  const pts: ForecastPoint[] = [];
  for (let h = -24; h <= 168; h += 6) {
    const drift = Math.sin(h / 22) * volatility * 0.4 + (h > 0 ? h * 0.03 : 0);
    const noise = ((Math.sin(h * 1.7) + Math.cos(h * 0.9)) / 2) * volatility * 0.2;
    const central = clamp(baseline + drift + noise, 5, 98);
    const spread = h <= 0 ? 0 : Math.min(28, (h / 168) * 22 + 3);
    pts.push({
      hour: h,
      central: round(central),
      low: round(clamp(central - spread, 0, 100)),
      high: round(clamp(central + spread, 0, 100)),
      observed: h <= 0 ? round(central) : undefined,
    });
  }
  return pts;
}

function clamp(n: number, lo: number, hi: number) { return Math.min(hi, Math.max(lo, n)); }
function round(n: number) { return Math.round(n * 10) / 10; }

/* ------------------------------------------------------------------ */
/* Decision impact — directive → projected metric shift                */
/* ------------------------------------------------------------------ */

export interface DirectiveImpactPreset {
  id: string;
  title: string;
  region: string;
  effects: { label: string; before: number; after: number; unit?: string; invert?: boolean }[];
}

export const DIRECTIVE_IMPACTS: DirectiveImpactPreset[] = [
  {
    id: 'cape-reroute',
    title: 'Divert Basra–Jamnagar via Cape reroute',
    region: 'Hormuz',
    effects: [
      { label: 'National resilience',   before: 44, after: 71, unit: '/100' },
      { label: 'Refinery cover',        before:  9.1, after: 11.6, unit: 'd' },
      { label: 'Logistics recovery',    before: 41, after: 82, unit: '%' },
      { label: 'Delay exposure',        before: 96, after: 24, unit: 'h', invert: true },
      { label: 'Freight uplift',        before: 34, after: 12, unit: '%', invert: true },
    ],
  },
  {
    id: 'spr-draw',
    title: 'Release 1.4 mmbbl from strategic reserve',
    region: 'National',
    effects: [
      { label: 'Refinery cover',        before:  9.1, after: 12.0, unit: 'd' },
      { label: 'Reserve cover',         before: 12.0, after: 11.1, unit: 'd', invert: true },
      { label: 'Market stabilisation',  before: 48, after: 74, unit: '%' },
      { label: 'Directive latency',     before:  0,  after:  6, unit: 'h', invert: true },
    ],
  },
  {
    id: 'red-sea-hold',
    title: 'Hold Sidi Kerir–Vadinar nominations 48h',
    region: 'Red Sea',
    effects: [
      { label: 'Premium exposure',      before: 18, after:  4, unit: '%', invert: true },
      { label: 'Arrival slip',          before: 52, after: 36, unit: 'h', invert: true },
      { label: 'Optionality retained',  before: 40, after: 88, unit: '%' },
      { label: 'Charter commit fee',    before:  0, after:  1, unit: '%', invert: true },
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Multi-incident comparison — condensed thread snapshots              */
/* ------------------------------------------------------------------ */

export interface IncidentSnapshot {
  id: string;
  incident: string;
  corridor: string;
  progression: 'escalating' | 'holding' | 'de-escalating';
  confidence: number;
  confidenceHistory: number[]; // sparkline
  impactScore: number; // 0..100 severity
  window: string;
}

export const INCIDENT_SNAPSHOTS: IncidentSnapshot[] = [
  {
    id: 'wf-101',
    incident: 'Hormuz — VLCC speed collapse',
    corridor: 'Hormuz',
    progression: 'escalating',
    confidence: 92,
    confidenceHistory: [70, 74, 78, 84, 86, 89, 92],
    impactScore: 86,
    window: '30–48h',
  },
  {
    id: 'wf-102',
    incident: 'Red Sea — war-risk premium spike',
    corridor: 'Red Sea',
    progression: 'holding',
    confidence: 84,
    confidenceHistory: [64, 70, 74, 80, 82, 83, 84],
    impactScore: 58,
    window: '36–52h',
  },
  {
    id: 'wf-103',
    incident: 'Malacca — Paradip berth congestion',
    corridor: 'Malacca',
    progression: 'de-escalating',
    confidence: 77,
    confidenceHistory: [72, 74, 76, 78, 78, 77, 77],
    impactScore: 24,
    window: '4–6h',
  },
];
