// Shared domain types for the SakshamAI platform.
// Conceptually stable per the brief: 0–100 hazard score and the four risk tiers.

export type RiskTier =
  | 'optimal'
  | 'early_friction'
  | 'significant_disruption'
  | 'critical_crisis';

export type UserRole =
  | 'control_room'
  | 'refinery_manager'
  | 'logistics'
  | 'policy_analyst'
  | 'executive';

export interface User {
  id: string;
  name: string;
  role: UserRole;
  org: string;
  email: string;
}

export interface Corridor {
  id: string;
  name: string;
  /** Chokepoint the corridor is known by. */
  chokepoint: string;
  /** Center point for globe overlays. */
  lat: number;
  lon: number;
  /** Polygon-ish boundary as [lon, lat] pairs for the highlighted region. */
  boundary: Array<[number, number]>;
}

export type RouteKind = 'sea' | 'pipeline' | 'rail';

export interface Route {
  id: string;
  label: string;
  origin: string;
  destination: string;
  corridorId: string;
  /** Transport mode — distinguishes sea lanes, pipelines and rail rakes. */
  kind: RouteKind;
  /** Approximate great-circle path as [lon, lat] pairs. */
  path: Array<[number, number]>;
}

export interface RiskScore {
  routeId: string;
  hazardScore: number; // 0–100
  riskTier: RiskTier;
  confidence: number; // 0–1
  updatedAt: string; // ISO
  /** Per-agent signal contributions feeding the fused score. */
  drivers: RiskDriver[];
  /** True when the coordinator is running on partial/stale inputs. */
  degraded: boolean;
}

export interface RiskDriver {
  agent: 'news' | 'ais' | 'price' | 'refinery';
  label: string;
  contribution: number; // 0–100, relative weight
  note: string;
}

export type DeviationType =
  | 'speed_drop'
  | 'course_change'
  | 'loiter'
  | 'reroute'
  | 'ais_gap';

export interface Vessel {
  id: string;
  name: string;
  imo: string;
  vesselClass: 'VLCC' | 'Suezmax' | 'Aframax' | 'Panamax' | 'LNG';
  flag: string;
  lat: number;
  lon: number;
  heading: number; // degrees
  speed: number; // knots, current
  baselineSpeed: number; // knots, expected
  corridorId: string;
  routeId?: string;
  progress?: number;
  laneOffset?: number;
  cargo: string;
  deviation: DeviationEvent | null;
  /** Recent speed history for the tracking panel sparkline. */
  history: VesselSample[];
}

export interface VesselSample {
  t: string; // ISO
  speed: number;
  heading: number;
}

export interface DeviationEvent {
  vesselId: string;
  type: DeviationType;
  corridorId: string;
  baselineSpeed: number;
  currentSpeed: number;
  magnitude: number; // 0–1 severity
  detectedAt: string;
}

export interface RefineryPlant {
  id: string;
  name: string;
  location: string;
  capacityKbd: number; // kilo-barrels/day
  maxSulfurPct: number;
  minApiGravity: number;
  maxApiGravity: number;
  bufferDays: number; // crude cover remaining
}

export interface CrudeGrade {
  id: string;
  name: string;
  source: string;
  sulfurPct: number;
  apiGravity: number;
  pricePerBbl: number;
}

export interface CompatibilityVerdict {
  plantId: string;
  crudeId: string;
  crudeName: string;
  source: string;
  sulfurOk: boolean;
  apiOk: boolean;
  verdict: 'pass' | 'marginal' | 'fail';
  matchScore: number; // 0–100
  etaDays: number;
  pricePerBbl: number;
  premiumAvoided?: number;
}

/**
 * Competing scenario the Recommendation Agent tracks under the hood.
 * 2-3 hypotheses per recommendation; probabilities sum to 100.
 */
export interface CorridorHypothesis {
  /** Short scenario label, e.g. "Temporary blockade" */
  scenario: string;
  /** Probability this scenario is the true state (0-100, all sum to 100) */
  probability: number;
  /** One-line implied action if this scenario is correct */
  impliedAction: string;
}

/**
 * One step in the agentic deliberation loop (Planner / Critic / Final).
 * All three are stored so the back-and-forth is fully inspectable.
 */
export interface AgenticStep {
  role: 'planner' | 'critic' | 'final';
  headline: string;
  reasoning: string;
  /** Critic-only: did it approve or request a revision? */
  verdict?: 'approved' | 'revision_required';
  /** Critic-only: the single weakest assumption identified. */
  weakestAssumption?: string;
  /** Critic-only: the specific revision it requested. */
  requiredRevision?: string;
  /** Final-only: what changed vs. the planner draft because of the critique. */
  adjustedBecause?: string;
  generatedAt: string;
}

/** Full trace of the Planner → Critic → Final agentic loop. */
export interface AgenticTrace {
  plannerDraft: AgenticStep;
  critique: AgenticStep;
  /** null when the critic approved the draft without revision. */
  finalRevised: AgenticStep | null;
}

/** Injected context from a past similar scenario run. */
export interface PriorRunContext {
  /** Scenario signature that matched (corridorId::disruptionType). */
  signature: string;
  /** When the past run was generated. */
  ranAt: string;
  /** Summary of the past run's outcome / recommendation. */
  outcome: string;
  /** What the current recommendation changed because of the prior run. */
  adjustedBecause: string;
}

// ---------------------------------------------------------------------------
// Verification pass — anti-hallucination proof
// ---------------------------------------------------------------------------

/** A single factual claim extracted from the rationale, cross-checked. */
export interface ClaimVerification {
  claim: string;
  /** What data source the claim was checked against. */
  source: string;
  status: 'verified' | 'unverified' | 'partially_verified';
  confidence: number; // 0-1
  /** One-line evidence or explanation. */
  evidence: string;
}

/** Full verification report attached to a Recommendation. */
export interface VerificationReport {
  totalClaims: number;
  verified: number;
  unverified: number;
  partiallyVerified: number;
  /** Aggregate confidence across all claims. */
  overallConfidence: number; // 0-1
  claims: ClaimVerification[];
  checkedAt: string;
}

// ---------------------------------------------------------------------------
// Agent Disagreement Transcript
// ---------------------------------------------------------------------------

/** One agent's one-sentence stance on a crude option. */
export interface AgentPosition {
  agent: 'logistics' | 'compliance' | 'finance' | 'spr';
  position: string;
  /** Does this agent support the option? */
  supports: boolean;
}

/** The Executive agent's final ruling after reading all four positions. */
export interface ExecutiveRuling {
  decision: 'approve' | 'conditional' | 'reject';
  reasoning: string;
  /** Names of agents whose positions were overruled. */
  overruled: string[];
  overruleJustification: string;
}

/** Full disagreement transcript for one crude option. */
export interface DisagreementTranscript {
  crudeId: string;
  crudeName: string;
  agentPositions: AgentPosition[];
  executiveRuling: ExecutiveRuling;
}

// ---------------------------------------------------------------------------
// Recommendation (aggregates all agentic outputs)
// ---------------------------------------------------------------------------

export interface Recommendation {
  id: string;
  plantId: string;
  plantName: string;
  routeId: string;
  headline: string;
  rationale: string;
  options: CompatibilityVerdict[];
  historicalCases: HistoricalCase[];
  generatedAt: string;
  /**
   * Competing corridor hypotheses the LLM tracks internally.
   * 2-3 entries whose probabilities sum to 100.
   * Optional — absent only if the recommendation engine couldn't generate them.
   */
  hypotheses?: CorridorHypothesis[];
  /** Agentic deliberation trace — Planner → Critic → Final. */
  agenticTrace?: AgenticTrace;
  /** Injected context from a past similar scenario run, if one existed. */
  priorRunContext?: PriorRunContext;
  /** Anti-hallucination: verification of factual claims in the rationale. */
  verification?: VerificationReport;
  /** Multi-agent disagreement transcripts — one per crude option. */
  disagreementTranscripts?: DisagreementTranscript[];
}


export interface HistoricalCase {
  id: string;
  title: string;
  year: number;
  corridor: string;
  outcome: string;
  similarity: number; // 0–1
}

export type AlertSeverity = 'info' | 'warning' | 'critical';

export interface AlertEvent {
  id: string;
  severity: AlertSeverity;
  title: string;
  body: string;
  corridorId?: string;
  routeId?: string;
  fromTier?: RiskTier;
  toTier?: RiskTier;
  createdAt: string;
  /** Set when the coordinator emitted this on degraded/partial data. */
  degraded?: boolean;
  read?: boolean;
  /** Facility / corridor the alert concerns, for the toast + detail view. */
  facility?: string;
  /** One-line operator guidance surfaced in the detail slide-over. */
  recommendedAction?: string;
  /** Team the event routes to. */
  assignedTeam?: string;
  acknowledged?: boolean;
  resolved?: boolean;
}

export interface PricePoint {
  t: string; // ISO date
  brent: number;
  wti: number;
  dubai: number;
}

export interface DelayRecord {
  date: string;
  corridorId: string;
  vesselClass: Vessel['vesselClass'];
  avgDelayHours: number;
  transits: number;
}

export interface CorridorRisk {
  corridorId: string;
  name: string;
  hazardScore: number;
  riskTier: RiskTier;
  vesselsAffected: number;
}

export interface HeatCell {
  corridorId: string;
  bucket: string; // time bucket label
  hazardScore: number;
  riskTier: RiskTier;
}

export interface ReportCertificate {
  id: string;
  title: string;
  kind: 'situation' | 'certificate' | 'audit';
  status: 'available' | 'generating' | 'failed';
  progress?: number; // 0–100 while generating
  createdAt: string;
  sizeKb?: number;
}

export interface SystemHealth {
  t: string;
  queryLatencyMs: number;
  ingestRate: number;
  errorRate: number;
}

export interface PipelineStatus {
  id: 'news' | 'ais' | 'price' | 'refinery';
  label: string;
  enabled: boolean;
  lastPollAt: string;
  throughput: number;
  degraded: boolean;
}

export interface IncidentLog {
  id: string;
  level: 'info' | 'warn' | 'error';
  source: string;
  message: string;
  at: string;
}

export interface VesselIntel {
  vesselId: string;
  vesselName: string;
  vesselClass: Vessel['vesselClass'];
  corridorId: string;
  corridorName: string;
  speed: number;
  baselineSpeed: number;
  deviationType: DeviationType | null;
  crudeName: string;
  sulfurPct: number;
  apiGravity: number;
  destPlantId: string;
  destPlantName: string;
  destPort: string;
  verdict: 'pass' | 'marginal' | 'fail';
  matchScore: number;
  /** One plain-language line explaining the compatibility verdict. */
  plainLine: string;
  etaDays: number;
}

export interface SprReserve {
  daysCover: number;
  targetDays: number;
  volumeMmbbl: number;
  drawdownPerDay: number;
}
