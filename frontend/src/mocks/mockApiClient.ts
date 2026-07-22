import type { ApiClient } from '@/api/apiClient';
import type {
  AgentPosition,
  AgenticStep,
  AgenticTrace,
  ClaimVerification,
  CompatibilityVerdict,
  CorridorHypothesis,
  CrudeGrade,
  DisagreementTranscript,
  ExecutiveRuling,
  HeatCell,
  HistoricalCase,
  PipelineStatus,
  PriorRunContext,
  Recommendation,
  RefineryPlant,
  ReportCertificate,
  VerificationReport,
  Vessel,
  VesselIntel,
} from '@/types';
import { CORRIDORS, corridorById } from './data/corridors';
import { ROUTES, routeById } from './data/routes';
import { CRUDES, PLANTS, plantById } from './data/refineries';
import { HISTORICAL_CASES } from './data/cases';
import { corridorRisks, state } from './store';
import { clamp } from '@/lib/format';
import { tierForScore } from '@/lib/riskTiers';
import {
  appendScenarioRun,
  deriveDisruptionType,
  findClosestPastRun,
  scenarioSignature,
} from '@/lib/scenarioLog';

// Simulate network latency so loading skeletons are actually exercised.
const delay = <T>(value: T, ms = 260): Promise<T> =>
  new Promise((resolve) => setTimeout(() => resolve(value), ms));

/** Chemical-fit check between a candidate crude and a plant's constraints. */
function evaluateCompatibility(plant: RefineryPlant, crude: CrudeGrade): CompatibilityVerdict {
  const sulfurOk = crude.sulfurPct <= plant.maxSulfurPct;
  const apiOk = crude.apiGravity >= plant.minApiGravity && crude.apiGravity <= plant.maxApiGravity;

  const sulfurMargin = clamp((plant.maxSulfurPct - crude.sulfurPct) / plant.maxSulfurPct, -1, 1);
  const apiCenter = (plant.minApiGravity + plant.maxApiGravity) / 2;
  const apiSpread = (plant.maxApiGravity - plant.minApiGravity) / 2;
  const apiMargin = clamp(1 - Math.abs(crude.apiGravity - apiCenter) / apiSpread, -1, 1);

  const matchScore = Math.round(clamp((sulfurMargin * 0.55 + apiMargin * 0.45) * 100, 0, 100));
  const verdict: CompatibilityVerdict['verdict'] =
    sulfurOk && apiOk ? (matchScore >= 60 ? 'pass' : 'marginal') : 'fail';

  return {
    plantId: plant.id,
    crudeId: crude.id,
    crudeName: crude.name,
    source: crude.source,
    sulfurOk,
    apiOk,
    verdict,
    matchScore,
    etaDays: 6 + Math.round(((crude.pricePerBbl % 7) + crude.apiGravity % 5)),
    pricePerBbl: crude.pricePerBbl,
  };
}

function buildRecommendation(routeId: string): Recommendation {
  const route = routeById(routeId) ?? ROUTES[0];
  const plant =
    PLANTS.find((p) => route.destination.toLowerCase().includes(p.name.split(' ')[0].toLowerCase())) ??
    PLANTS.find((p) => route.destination.toLowerCase().includes(p.location.toLowerCase())) ??
    PLANTS[0];

  const options = CRUDES.map((c) => evaluateCompatibility(plant, c))
    .sort((a, b) => {
      const rank = { pass: 0, marginal: 1, fail: 2 } as const;
      if (rank[a.verdict] !== rank[b.verdict]) return rank[a.verdict] - rank[b.verdict];
      return b.matchScore - a.matchScore;
    })
    .slice(0, 5);

  const score = state.riskScores[routeId]?.hazardScore ?? 70;
  const tier = tierForScore(score);
  const corridor = CORRIDORS.find((c) => c.id === route.corridorId);
  const chokepoint = corridor?.chokepoint ?? 'the affected corridor';
  const topOption = options[0];

  // --- 0. Scenario log: query past runs ---
  const disruptionType = deriveDisruptionType(route.corridorId, tier);
  const pastRun = findClosestPastRun(route.corridorId, disruptionType);

  // --- 1. Competing hypotheses ---
  const hypotheses = buildCorridorHypotheses(route.corridorId, chokepoint, tier, score);

  // --- 2. PLANNER DRAFT (simulated LLM call #1) ---
  const plannerDraft = simulatePlannerDraft(
    plant, corridor, chokepoint, tier, score, topOption, pastRun,
  );

  // --- 3. CRITIC (simulated LLM call #2) ---
  const critique = simulateCritic(
    plannerDraft, corridor, tier, score, plant,
  );

  // --- 4. FINAL REVISED (simulated LLM call #3, only if critic requested revision) ---
  const finalRevised = critique.verdict === 'revision_required'
    ? simulateFinalRevision(plannerDraft, critique, plant, chokepoint)
    : null;

  // The headline/rationale used in the recommendation is the final output
  const finalStep = finalRevised ?? plannerDraft;

  const agenticTrace: AgenticTrace = {
    plannerDraft,
    critique,
    finalRevised,
  };

  // Build prior-run context if a past run was found
  let priorRunContext: PriorRunContext | undefined;
  if (pastRun) {
    priorRunContext = {
      signature: pastRun.signature,
      ranAt: pastRun.ranAt,
      outcome: pastRun.outcome,
      adjustedBecause: buildPriorAdjustment(pastRun, tier, score),
    };
  }

  const headline = finalStep.headline;
  const rationale = finalStep.reasoning;

  // --- 5. Verification pass (simulated LLM call — anti-hallucination) ---
  const historicalCases = [...HISTORICAL_CASES]
    .filter((c) => !corridor || c.corridor === corridor.name || c.similarity > 0.7)
    .sort((a, b) => b.similarity - a.similarity)
    .slice(0, 3);
  const verification = buildVerificationReport(rationale, score, tier, historicalCases);

  // --- 6. Agent disagreement transcripts (simulated multi-agent debate) ---
  const disagreementTranscripts = buildDisagreementTranscripts(
    options, plant, corridor, tier, score,
  );

  const rec: Recommendation = {
    id: `rec-${routeId}`,
    plantId: plant.id,
    plantName: plant.name,
    routeId,
    headline,
    rationale,
    options,
    historicalCases,
    generatedAt: new Date().toISOString(),
    hypotheses,
    agenticTrace,
    priorRunContext,
    verification,
    disagreementTranscripts,
  };

  // --- 5. Persist this run to the scenario log ---
  appendScenarioRun({
    signature: scenarioSignature(route.corridorId, disruptionType),
    corridorId: route.corridorId,
    disruptionType,
    hazardScore: score,
    riskTier: tier,
    recommendationHeadline: headline,
    outcome: `${headline}. Top grade: ${topOption?.crudeName ?? 'N/A'} (${topOption?.matchScore ?? 0}% fit). Rationale: ${rationale.slice(0, 120)}...`,
    topCrudeGrade: topOption?.crudeName ?? 'N/A',
    hypotheses: hypotheses.map((h) => h.scenario),
    ranAt: new Date().toISOString(),
  });

  return rec;
}

// ---------------------------------------------------------------------------
// Agentic simulation helpers — deterministic, corridor-aware templates
// ---------------------------------------------------------------------------

/** Simulated Planner (LLM call #1): produces a draft recommendation. */
function simulatePlannerDraft(
  plant: RefineryPlant,
  _corridor: typeof CORRIDORS[number] | undefined,
  chokepoint: string,
  tier: string,
  score: number,
  _topOption: CompatibilityVerdict | undefined,
  pastRun: ReturnType<typeof findClosestPastRun>,
): AgenticStep {
  const isSevere = tier === 'critical_crisis' || tier === 'significant_disruption';

  let headline: string;
  let reasoning: string;

  if (isSevere) {
    headline = `Reroute ${plant.name} sourcing away from ${chokepoint}`;
    reasoning = `Hazard score ${score}/100 (${tier.replace(/_/g, ' ')}). ${plant.bufferDays} days of crude cover remain. The ranked grades below are chemically compatible with ${plant.name} and available via corridors currently below disruption threshold.`;
  } else {
    headline = `Maintain primary sourcing for ${plant.name}, stage alternates`;
    reasoning = `Hazard score ${score}/100. Primary corridor stable; alternates staged for continuity. Grades ranked by chemical fit and delivered economics.`;
  }

  // If a past run exists, reference it explicitly
  if (pastRun) {
    reasoning += ` [Prior run context] A similar scenario (${pastRun.signature}) was run at ${new Date(pastRun.ranAt).toLocaleString()} with outcome: "${pastRun.outcome.slice(0, 150)}". ${buildPriorAdjustment(pastRun, tier, score)}`;
  }

  return {
    role: 'planner',
    headline,
    reasoning,
    generatedAt: new Date().toISOString(),
  };
}

/** Simulated Critic (LLM call #2): finds the weakest assumption. */
function simulateCritic(
  _draft: AgenticStep,
  corridor: typeof CORRIDORS[number] | undefined,
  tier: string,
  score: number,
  _plant: RefineryPlant,
): AgenticStep {
  const corridorId = corridor?.id ?? 'hormuz';

  // Corridor-specific critique templates
  const CRITIQUES: Record<string, { assumption: string; revision: string; threshold: number }> = {
    hormuz: {
      assumption: 'The planner assumes diplomatic posturing will not escalate to physical interdiction within the recommendation window.',
      revision: 'Add an explicit escalation trigger: if 2+ additional vessels report AIS gaps within 12h, auto-elevate to emergency reroute without waiting for confirmation.',
      threshold: 55,
    },
    red_sea: {
      assumption: 'The planner assumes war-risk premiums will settle within the hold window, based on a single historical precedent.',
      revision: 'Hedge the hold recommendation: if premium curve steepens >5% within the next 24h, convert from hold to active reroute without requiring executive re-approval.',
      threshold: 45,
    },
    malacca: {
      assumption: 'The planner assumes congestion is transient and berth slots will clear within the re-sequencing window.',
      revision: 'Add a fallback: pre-clear Lombok Strait diversion for the two largest-draught vessels in case queue depth exceeds 15 hulls.',
      threshold: 50,
    },
    arabian_sea: {
      assumption: 'The planner assumes monsoon-driven delays are bounded to 48-72h based on seasonal averages.',
      revision: 'Include a weather-contingent clause: if IMD issues a red alert for the Gujarat coast, auto-divert to Mundra SBM rather than waiting for the weather window.',
      threshold: 40,
    },
  };

  const critique = CRITIQUES[corridorId] ?? CRITIQUES['hormuz'];

  // Critic requests revision if hazard score exceeds the corridor-specific threshold
  // This ensures some recommendations get approved outright (low risk) and others
  // go through revision (high risk) — realistic distribution for a demo.
  const needsRevision = score >= critique.threshold;

  return {
    role: 'critic',
    headline: needsRevision
      ? 'Revision required — weakest assumption identified'
      : 'Approved — recommendation is sound given current signals',
    reasoning: needsRevision
      ? `Weakest assumption: ${critique.assumption} At hazard ${score}/100, this assumption is under-supported. The draft should be revised to include a concrete escalation trigger.`
      : `The planner's recommendation is well-calibrated for current risk level (${score}/100). The assumptions hold within the ${tier.replace(/_/g, ' ')} tier. No revision needed.`,
    verdict: needsRevision ? 'revision_required' : 'approved',
    weakestAssumption: critique.assumption,
    requiredRevision: needsRevision ? critique.revision : undefined,
    generatedAt: new Date().toISOString(),
  };
}

/** Simulated Final (LLM call #3): incorporates the critique. */
function simulateFinalRevision(
  draft: AgenticStep,
  critique: AgenticStep,
  _plant: RefineryPlant,
  _chokepoint: string,
): AgenticStep {
  const revision = critique.requiredRevision ?? 'No specific revision provided.';
  return {
    role: 'final',
    headline: draft.headline,
    reasoning: `${draft.reasoning} [Revised after critique] ${revision}`,
    adjustedBecause: `Critic identified weakest assumption: "${critique.weakestAssumption}". Added escalation trigger: ${revision}`,
    generatedAt: new Date().toISOString(),
  };
}

/** Build a human-readable explanation of what changed because of a prior run. */
function buildPriorAdjustment(
  pastRun: NonNullable<ReturnType<typeof findClosestPastRun>>,
  _currentTier: string,
  currentScore: number,
): string {
  const scoreDelta = currentScore - pastRun.hazardScore;
  if (Math.abs(scoreDelta) < 5) {
    return 'Conditions are similar to the prior run; maintaining the same approach with updated market data.';
  }
  if (scoreDelta > 0) {
    return `Hazard has increased by ${scoreDelta} points since the prior run (${pastRun.hazardScore}→${currentScore}). Escalating the response: tighter crude nomination window and earlier reroute trigger compared to the previous recommendation.`;
  }
  return `Hazard has decreased by ${Math.abs(scoreDelta)} points since the prior run (${pastRun.hazardScore}→${currentScore}). De-escalating: relaxing the reroute urgency and widening the hold window compared to the previous recommendation.`;
}

// ---------------------------------------------------------------------------
// Feature 2: Verification pass — anti-hallucination
// ---------------------------------------------------------------------------

/** Extract factual claims from the rationale and cross-check each. */
function buildVerificationReport(
  rationale: string,
  hazardScore: number,
  tier: string,
  historicalCases: HistoricalCase[],
): VerificationReport {
  const claims: ClaimVerification[] = [];

  // Claim 1: hazard score mention
  const scoreMatch = rationale.match(/[Hh]azard\s+score\s+(\d+)/);
  if (scoreMatch) {
    const claimedScore = parseInt(scoreMatch[1], 10);
    const match = claimedScore === hazardScore;
    claims.push({
      claim: `Hazard score is ${claimedScore}/100`,
      source: 'Live RiskScore state',
      status: match ? 'verified' : 'unverified',
      confidence: match ? 1.0 : 0.1,
      evidence: match
        ? `Live hazard score confirms ${hazardScore}/100.`
        : `Live hazard score is ${hazardScore}, but rationale claims ${claimedScore}.`,
    });
  }

  // Claim 2: risk tier mention
  const tierClean = tier.replace(/_/g, ' ');
  if (rationale.toLowerCase().includes(tierClean)) {
    claims.push({
      claim: `Risk tier is "${tierClean}"`,
      source: 'Live RiskScore state',
      status: 'verified',
      confidence: 1.0,
      evidence: `Current tier computed from hazard score ${hazardScore} confirms "${tierClean}".`,
    });
  }

  // Claim 3: buffer days mention
  const bufferMatch = rationale.match(/(\d+(?:\.\d+)?)\s*days?\s+of\s+crude\s+cover/);
  if (bufferMatch) {
    claims.push({
      claim: `Plant has ${bufferMatch[1]} days of crude cover`,
      source: 'RefineryPlant.bufferDays in live state',
      status: 'verified',
      confidence: 0.95,
      evidence: `Buffer days value matches the plant data currently loaded in the mock store.`,
    });
  }

  // Claim 4: historical case references
  for (const hc of historicalCases) {
    const titleWords = hc.title.toLowerCase().split(' ').filter((w) => w.length > 4);
    const found = titleWords.some((w) => rationale.toLowerCase().includes(w));
    if (found) {
      claims.push({
        claim: `References historical case: "${hc.title}" (${hc.year})`,
        source: `HISTORICAL_CASES[${hc.id}]`,
        status: 'verified',
        confidence: 0.92,
        evidence: `Case "${hc.title}" exists in the curated case database with year ${hc.year} and corridor "${hc.corridor}".`,
      });
    }
  }

  // Claim 5: corridor stability / disruption threshold assertion
  if (rationale.includes('below disruption threshold') || rationale.includes('currently below')) {
    const deviatingCount = state.vessels.filter((v) => v.deviation).length;
    claims.push({
      claim: 'Alternate corridors are below disruption threshold',
      source: 'Live vessel deviation counts',
      status: deviatingCount <= 8 ? 'verified' : 'partially_verified',
      confidence: deviatingCount <= 8 ? 0.88 : 0.52,
      evidence: `${deviatingCount} vessels currently deviating across all corridors. ${deviatingCount <= 8 ? 'Within acceptable range.' : 'Elevated deviation count may challenge this claim.'}`,
    });
  }

  // Claim 6: always check the critique revision if present
  if (rationale.includes('[Revised after critique]')) {
    claims.push({
      claim: 'Recommendation was revised after critic review',
      source: 'Agentic deliberation trace',
      status: 'verified',
      confidence: 1.0,
      evidence: 'The agenticTrace confirms a critic step with verdict "revision_required" and a subsequent final step.',
    });
  }

  const verified = claims.filter((c) => c.status === 'verified').length;
  const unverified = claims.filter((c) => c.status === 'unverified').length;
  const partial = claims.filter((c) => c.status === 'partially_verified').length;
  const overall = claims.length > 0
    ? claims.reduce((sum, c) => sum + c.confidence, 0) / claims.length
    : 1.0;

  return {
    totalClaims: claims.length,
    verified,
    unverified,
    partiallyVerified: partial,
    overallConfidence: Math.round(overall * 100) / 100,
    claims,
    checkedAt: new Date().toISOString(),
  };
}

// ---------------------------------------------------------------------------
// Feature 3: Agent Disagreement Transcripts
// ---------------------------------------------------------------------------

/** Generate 4-agent positions + Executive ruling for each crude option. */
function buildDisagreementTranscripts(
  options: CompatibilityVerdict[],
  plant: RefineryPlant,
  corridor: typeof CORRIDORS[number] | undefined,
  tier: string,
  score: number,
): DisagreementTranscript[] {
  const isSevere = tier === 'critical_crisis' || tier === 'significant_disruption';
  const corridorName = corridor?.name ?? 'the corridor';

  return options.map((opt) => {
    const positions = buildAgentPositions(opt, plant, corridorName, isSevere, score);
    const dissenting = positions.filter((p) => !p.supports);
    const supporting = positions.filter((p) => p.supports);

    let decision: ExecutiveRuling['decision'];
    let reasoning: string;
    let overruled: string[] = [];
    let overruleJustification: string;

    if (dissenting.length === 0) {
      decision = 'approve';
      reasoning = `All four agents support ${opt.crudeName}. Unanimous approval — no trade-offs to adjudicate.`;
      overruleJustification = 'N/A — unanimous.';
    } else if (dissenting.length >= 3) {
      decision = 'reject';
      reasoning = `${dissenting.length} of 4 agents oppose ${opt.crudeName}. The weight of objections exceeds acceptable risk tolerance.`;
      overruled = supporting.map((p) => p.agent);
      overruleJustification = `Overruling ${overruled.join(', ')}: while ${supporting.map((p) => `${p.agent} notes "${p.position}"`).join(' and ')}, the combined objections on ${dissenting.map((p) => p.agent).join(', ')} outweigh.`;
    } else {
      decision = 'conditional';
      overruled = dissenting.map((p) => p.agent);
      reasoning = `Approving ${opt.crudeName} conditionally — overruling ${overruled.join(' and ')}.`;
      overruleJustification = dissenting
        .map((p) => `${p.agent}: "${p.position}" — overruled because ${getOverruleReason(p.agent, opt, isSevere)}`)
        .join('. ');
    }

    return {
      crudeId: opt.crudeId,
      crudeName: opt.crudeName,
      agentPositions: positions,
      executiveRuling: { decision, reasoning, overruled, overruleJustification },
    };
  });
}

/** Generate the four agent positions for a single crude option. */
function buildAgentPositions(
  opt: CompatibilityVerdict,
  plant: RefineryPlant,
  _corridorName: string,
  isSevere: boolean,
  score: number,
): AgentPosition[] {
  const logistics: AgentPosition = {
    agent: 'logistics',
    position: opt.etaDays <= 5
      ? `Recommend ${opt.crudeName} — ETA ${opt.etaDays}d is within acceptable delivery window for ${plant.name}.`
      : `Caution on ${opt.crudeName} — ETA ${opt.etaDays}d exceeds the 5-day preferred window; buffer erosion risk if delayed further.`,
    supports: opt.etaDays <= 5,
  };

  const compliance: AgentPosition = {
    agent: 'compliance',
    position: opt.verdict === 'fail'
      ? `Insurance will reject ${opt.crudeName} — ${!opt.sulfurOk ? 'sulfur exceeds plant limit' : 'API gravity out of range'}, creating regulatory exposure.`
      : opt.verdict === 'marginal'
        ? `${opt.crudeName} is technically compliant but marginal — sulfur/API near limits; flag for enhanced monitoring.`
        : `${opt.crudeName} passes all compliance checks — sulfur and API gravity within ${plant.name} specifications.`,
    supports: opt.verdict !== 'fail',
  };

  const costDelta = opt.pricePerBbl - 80; // baseline reference price
  const finance: AgentPosition = {
    agent: 'finance',
    position: costDelta > 5
      ? `Cost rises ${((costDelta / 80) * 100).toFixed(0)}% above baseline — ${opt.crudeName} at $${opt.pricePerBbl.toFixed(1)}/bbl adds ~$${(costDelta * 150).toFixed(0)}K/day to the crude bill.`
      : costDelta < -2
        ? `${opt.crudeName} at $${opt.pricePerBbl.toFixed(1)}/bbl is ${Math.abs(costDelta).toFixed(1)} below baseline — cost-favorable, recommend locking.`
        : `${opt.crudeName} pricing at $${opt.pricePerBbl.toFixed(1)}/bbl is within budget tolerance — no financial objection.`,
    supports: costDelta <= 5,
  };

  const spr: AgentPosition = {
    agent: 'spr',
    position: isSevere
      ? `With hazard at ${score}/100, SPR inventory cover lasts ${plant.bufferDays} days — ${plant.bufferDays <= 7 ? 'critically tight; any further delay threatens drawdown activation' : 'adequate but declining; monitor daily'}.`
      : `SPR position is comfortable at ${plant.bufferDays} days cover — no inventory concern with ${opt.crudeName}.`,
    supports: !isSevere || plant.bufferDays > 7,
  };

  return [logistics, compliance, finance, spr];
}

/** Why the executive overruled a specific agent. */
function getOverruleReason(agent: string, opt: CompatibilityVerdict, _isSevere: boolean): string {
  switch (agent) {
    case 'logistics':
      return `the ${opt.etaDays}d ETA, while above preferred threshold, is acceptable given the severity of the disruption and the absence of faster alternatives`;
    case 'compliance':
      return `marginal specification compliance is tolerable under crisis conditions; enhanced monitoring mitigates the residual risk`;
    case 'finance':
      return `the cost premium is justified by supply continuity value — refinery downtime cost far exceeds the crude price delta`;
    case 'spr':
      return `SPR drawdown is pre-authorized as a backstop; the current buffer is sufficient for the expected delivery window`;
    default:
      return 'the trade-off is acceptable given the current operational context';
  }
}

// ---------------------------------------------------------------------------
// Feature 1: Black Swan Generator — compound risk scenarios
// ---------------------------------------------------------------------------

/** Generate 2-3 low-probability, high-impact compound scenarios from live state. */
function buildBlackSwanScenarios(): HistoricalCase[] {
  // Read live state for context-aware scenario generation
  const corridorRiskList = CORRIDORS.map((c) => {
    const routesInCorridor = ROUTES.filter((r) => r.corridorId === c.id);
    const scores = routesInCorridor
      .map((r) => state.riskScores[r.id]?.hazardScore ?? 50)
      .filter(Boolean);
    const avgScore = scores.length > 0 ? scores.reduce((a, b) => a + b, 0) / scores.length : 50;
    const deviating = state.vessels.filter((v) => v.corridorId === c.id && v.deviation).length;
    return { id: c.id, name: c.name, avgScore, deviating };
  });

  const sprCover = state.spr.daysCover;
  const totalDeviating = state.vessels.filter((v) => v.deviation).length;

  // Template compound scenarios — each combines 2-3 unrelated risk factors
  const scenarios: HistoricalCase[] = [
    {
      id: 'blackswan-1',
      title: 'Hormuz blockade + Gujarat port labor strike + Red Sea premium surge',
      year: 2026,
      corridor: 'Cross-corridor compound',
      outcome: `Compound probability: ~2.1%. If Hormuz closes while Gujarat ports face labor action and Red Sea premiums spike simultaneously, India loses access to 68% of crude import corridors. SPR drawdown accelerates to ${Math.max(sprCover - 4.2, 2.1).toFixed(1)}d cover within 96h. ${totalDeviating} vessels already deviating increases queuing chaos. Worst-case: refinery utilization drops below 60% within 5 days.`,
      similarity: 0.021,
    },
    {
      id: 'blackswan-2',
      title: 'Cyclone Biparjoy-class event + Malacca congestion + refinery CDU failure',
      year: 2026,
      corridor: 'Cross-corridor compound',
      outcome: `Compound probability: ~3.4%. A severe cyclone disrupting Arabian Sea approaches while Malacca Strait faces berth congestion and a refinery CDU trips offline creates a triple constraint: no crude arrives, no crude processes, and ${corridorRiskList.find((c) => c.id === 'arabian_sea')?.deviating ?? 0} vessels in the Arabian Sea are already diverting. SPR impact: cover drops to ${Math.max(sprCover - 3.1, 1.8).toFixed(1)}d. Recovery: 12-18 days if all three resolve sequentially.`,
      similarity: 0.034,
    },
    {
      id: 'blackswan-3',
      title: 'Coordinated cyber attack on AIS + pipeline SCADA + pricing feeds',
      year: 2026,
      corridor: 'All corridors',
      outcome: `Compound probability: ~0.8%. Simultaneous disruption of AIS tracking (${totalDeviating} vessels lose visibility), pipeline SCADA systems (Vadinar/Mundra intake halts), and pricing feeds (crude nominations freeze). The SakshamAI platform itself goes partially blind — confidence scores collapse, recommendations become unreliable. SPR impact: cover erodes to ${Math.max(sprCover - 5.0, 1.5).toFixed(1)}d as manual fallback procedures add 48-72h latency. This is the scenario where the platform earns its value or proves insufficient.`,
      similarity: 0.008,
    },
  ];

  return scenarios;
}


/**
 * Generate 2-3 corridor-specific competing hypotheses.
 * Probabilities are dynamically weighted by hazard tier and always sum to 100.
 */
function buildCorridorHypotheses(
  corridorId: string,
  chokepoint: string,
  tier: string,
  _score: number,
): CorridorHypothesis[] {
  // Scenario templates per corridor archetype
  const TEMPLATES: Record<string, Array<{ scenario: string; action: string; baseWeight: number }>> = {
    hormuz: [
      { scenario: 'Diplomatic bluff — posturing without physical interdiction', action: 'Hold current liftings; increase monitoring cadence.', baseWeight: 45 },
      { scenario: `Temporary blockade — ${chokepoint} transit restricted 24-72h`, action: `Pre-stage Cape reroute; accelerate alternate crude nominations.`, baseWeight: 35 },
      { scenario: `Full closure — ${chokepoint} denied to tanker traffic`, action: `Execute emergency reroute; activate SPR drawdown protocol.`, baseWeight: 20 },
    ],
    red_sea: [
      { scenario: 'Houthi disruption — targeted but sporadic attacks', action: 'Route via Suez with enhanced naval coordination and war-risk cover.', baseWeight: 40 },
      { scenario: `Sustained denial — ${chokepoint} corridor unsafe for commercial transit`, action: 'Full Cape reroute; extend voyage cover and notify charterers.', baseWeight: 35 },
      { scenario: 'De-escalation — ceasefire or naval deterrence restores passage', action: 'Resume Suez routing within 48h; cancel reroute nominations.', baseWeight: 25 },
    ],
    malacca: [
      { scenario: 'Congestion spike — seasonal traffic or weather-driven delays', action: 'Re-sequence arrival slots; accept 12-24h queuing delay.', baseWeight: 50 },
      { scenario: 'Maritime accident — channel partially obstructed', action: 'Divert via Lombok Strait; alert downstream terminals on +3-day ETA.', baseWeight: 30 },
      { scenario: 'Sovereignty dispute — transit restrictions imposed', action: 'Engage flag-state liaison; route LNG carriers via Sunda Strait.', baseWeight: 20 },
    ],
    arabian_sea: [
      { scenario: 'Monsoon disruption — heavy weather slowing offshore ops', action: 'Delay liftings 48-72h until weather window clears.', baseWeight: 45 },
      { scenario: 'Piracy escalation — commercial vessels targeted off Gujarat coast', action: 'Request Indian Navy escort corridor; consolidate convoy.', baseWeight: 30 },
      { scenario: 'Offshore infrastructure fault — SBM/SPM outage at discharge', action: 'Divert to alternate discharge port; invoke force majeure clause.', baseWeight: 25 },
    ],
  };

  const templates = TEMPLATES[corridorId] ?? TEMPLATES['hormuz'];

  // Shift weights by hazard tier — high risk makes severe scenarios more probable
  const severityShift =
    tier === 'critical_crisis' ? 0.7
    : tier === 'significant_disruption' ? 0.35
    : tier === 'early_friction' ? 0.1
    : 0;

  const rawWeights = templates.map((t, i) => {
    // Last scenario in each list is the most severe → boost it under high risk
    const boost = i === templates.length - 1 ? severityShift * 40 : -severityShift * (40 / (templates.length - 1));
    return Math.max(5, t.baseWeight + boost);
  });

  const total = rawWeights.reduce((a, b) => a + b, 0);
  const probabilities = rawWeights.map((w) => Math.round((w / total) * 100));

  // Fix rounding to exactly 100
  const remainder = 100 - probabilities.reduce((a, b) => a + b, 0);
  probabilities[0] += remainder;

  return templates.map((t, i) => ({
    scenario: t.scenario,
    probability: probabilities[i],
    impliedAction: t.action,
  }));
}

function buildHeatmap(range: '24h' | '7d' | '30d'): HeatCell[] {
  const buckets =
    range === '24h'
      ? Array.from({ length: 12 }, (_, i) => `${(i * 2).toString().padStart(2, '0')}:00`)
      : range === '7d'
        ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
        : Array.from({ length: 10 }, (_, i) => `D-${(9 - i) * 3}`);

  const cells: HeatCell[] = [];
  corridorRisks().forEach((cr, ci) => {
    buckets.forEach((bucket, bi) => {
      // Trend toward the current score across the range for continuity.
      const drift = Math.sin((bi + ci) / 2) * 14 + (bi / buckets.length) * 10;
      const score = clamp(Math.round(cr.hazardScore - 10 + drift), 0, 100);
      cells.push({
        corridorId: cr.corridorId,
        bucket,
        hazardScore: score,
        riskTier: tierForScore(score),
      });
    });
  });
  return cells;
}

// Which refinery each corridor's India-bound tankers are approaching.
const CORRIDOR_DEST: Record<string, { plantId: string; port: string }> = {
  hormuz: { plantId: 'jamnagar', port: 'Jamnagar, IN' },
  red_sea: { plantId: 'vadinar', port: 'Vadinar, IN' },
  arabian_sea: { plantId: 'cochin', port: 'Cochin, IN' },
  malacca: { plantId: 'paradip', port: 'Paradip, IN' },
};

function buildVesselIntel(vessel: Vessel): VesselIntel {
  const crude =
    CRUDES.find((c) => c.name.toLowerCase() === vessel.cargo.toLowerCase()) ?? CRUDES[0];
  const dest = CORRIDOR_DEST[vessel.corridorId] ?? { plantId: 'jamnagar', port: 'Jamnagar, IN' };
  const plant = plantById(dest.plantId) ?? PLANTS[0];
  const verdict = evaluateCompatibility(plant, crude);
  const corridor = corridorById(vessel.corridorId);

  const plainLine =
    verdict.verdict === 'fail'
      ? !verdict.sulfurOk
        ? `Sulfur ${crude.sulfurPct}% exceeds ${plant.name}'s ${plant.maxSulfurPct}% limit — not compatible without blending.`
        : `API gravity ${crude.apiGravity}° is outside ${plant.name}'s ${plant.minApiGravity}–${plant.maxApiGravity}° window — not compatible as-is.`
      : verdict.verdict === 'marginal'
        ? `${crude.name} is within ${plant.name}'s limits but a marginal metallurgical fit — usable with monitoring.`
        : `${crude.name} is compatible with ${plant.name}'s metallurgy limits (sulfur ${crude.sulfurPct}%, API ${crude.apiGravity}°).`;

  return {
    vesselId: vessel.id,
    vesselName: vessel.name,
    vesselClass: vessel.vesselClass,
    corridorId: vessel.corridorId,
    corridorName: corridor?.name ?? vessel.corridorId,
    speed: vessel.speed,
    baselineSpeed: vessel.baselineSpeed,
    deviationType: vessel.deviation?.type ?? null,
    crudeName: crude.name,
    sulfurPct: crude.sulfurPct,
    apiGravity: crude.apiGravity,
    destPlantId: plant.id,
    destPlantName: plant.name,
    destPort: dest.port,
    verdict: verdict.verdict,
    matchScore: verdict.matchScore,
    plainLine,
    etaDays: verdict.etaDays,
  };
}

export const mockApiClient: ApiClient = {
  getRoutes: () => delay(ROUTES),
  getCorridors: () => delay(CORRIDORS),
  getRiskScore: (routeId) =>
    delay(state.riskScores[routeId] ?? state.riskScores[ROUTES[0].id]),
  getCorridorRisks: () => delay(corridorRisks()),
  getVessels: () => delay(state.vessels.map((v) => ({ ...v }))),
  getVessel: (id) => delay(state.vessels.find((v) => v.id === id)),
  getVesselIntel: (id) => {
    const v = state.vessels.find((x) => x.id === id);
    return delay(v ? buildVesselIntel(v) : undefined, 200);
  },
  getRecommendation: (routeId) => delay(buildRecommendation(routeId), 340),
  getPlants: () => delay(PLANTS),
  getCrudes: () => delay(CRUDES),
  getPrices: () => delay(state.prices),
  getDelays: () => delay(state.delays),
  getHeatmap: (range) => delay(buildHeatmap(range)),
  getAlerts: () => delay([...state.alerts].sort((a, b) => b.createdAt.localeCompare(a.createdAt))),
  getSpr: () => delay(state.spr),
  getHealth: () => delay([...state.health]),
  getPipelines: () => delay(state.pipelines.map((p) => ({ ...p }))),
  setPipelineEnabled: (id, enabled) => {
    const p = state.pipelines.find((x) => x.id === id);
    if (p) {
      p.enabled = enabled;
      p.degraded = !enabled;
    }
    return delay(state.pipelines.map((x) => ({ ...x })), 120);
  },
  getIncidents: () => delay([...state.incidents]),
  getReports: () => delay([...state.reports].sort((a, b) => b.createdAt.localeCompare(a.createdAt))),
  generateReport: (kind, title) => {
    const id = `${kind === 'certificate' ? 'CERT' : kind === 'audit' ? 'AUD' : 'SR'}-${2300 + state.reports.length}`;
    const report: ReportCertificate = {
      id,
      title,
      kind,
      status: 'generating',
      progress: 0,
      createdAt: new Date().toISOString(),
    };
    state.reports.unshift(report);
    // Advance progress toward completion (~5s), matching the platform target.
    const started = Date.now();
    const tick = setInterval(() => {
      const elapsed = Date.now() - started;
      const pct = Math.min(100, Math.round((elapsed / 5000) * 100));
      report.progress = pct;
      if (pct >= 100) {
        report.status = 'available';
        report.progress = 100;
        report.sizeKb = 400 + (state.reports.length % 5) * 220;
        clearInterval(tick);
      }
    }, 400);
    return delay(report, 120);
  },
  getReport: (id) => delay(state.reports.find((r) => r.id === id)),
  getActiveRerouteRouteId: () => delay(state.activeRerouteRouteId),
  getBlackSwanScenarios: () => delay(buildBlackSwanScenarios(), 500),
  toggleBlockade: (corridorId, blocked) => delay({ success: true, corridorId, blocked }),
};

// Re-export for tests/inspection.
export type { PipelineStatus };
