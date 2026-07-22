/**
 * scenarioLog.ts — Append-only localStorage log for scenario runs.
 *
 * Every time the Recommendation Agent produces an output, the run is
 * persisted here keyed by a "scenario signature" (corridorId::disruptionType).
 * Before generating a new recommendation for a similar scenario, the pipeline
 * queries this log for the closest past run and injects its outcome as context.
 *
 * localStorage is fine for a hackathon; the cap is 50 entries (FIFO eviction).
 */

const STORAGE_KEY = 'saksham-scenario-log-v1';
const MAX_ENTRIES = 50;

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

export interface ScenarioLogEntry {
  /** Scenario signature: `corridorId::disruptionType` */
  signature: string;
  corridorId: string;
  disruptionType: string;
  hazardScore: number;
  riskTier: string;
  recommendationHeadline: string;
  /** Summary of what was recommended + outcome context. */
  outcome: string;
  topCrudeGrade: string;
  /** Scenario hypothesis labels that were active during this run. */
  hypotheses: string[];
  ranAt: string; // ISO
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Build the canonical signature from corridor + disruption type. */
export function scenarioSignature(corridorId: string, disruptionType: string): string {
  return `${corridorId}::${disruptionType}`;
}

/**
 * Derive a disruption-type label from corridor + risk tier.
 * This maps the current simulation state to a repeatable category
 * so past runs can be matched.
 */
export function deriveDisruptionType(corridorId: string, riskTier: string): string {
  const CORRIDOR_DISRUPTIONS: Record<string, Record<string, string>> = {
    hormuz: {
      critical_crisis: 'blockade',
      significant_disruption: 'constriction',
      early_friction: 'posturing',
      optimal: 'nominal',
    },
    red_sea: {
      critical_crisis: 'sustained_denial',
      significant_disruption: 'war_risk',
      early_friction: 'sporadic_attacks',
      optimal: 'nominal',
    },
    malacca: {
      critical_crisis: 'obstruction',
      significant_disruption: 'congestion',
      early_friction: 'delays',
      optimal: 'nominal',
    },
    arabian_sea: {
      critical_crisis: 'infrastructure_fault',
      significant_disruption: 'piracy',
      early_friction: 'monsoon',
      optimal: 'nominal',
    },
  };

  const map = CORRIDOR_DISRUPTIONS[corridorId] ?? CORRIDOR_DISRUPTIONS['hormuz'];
  return map[riskTier] ?? 'unknown';
}

// ---------------------------------------------------------------------------
// Storage operations
// ---------------------------------------------------------------------------

function readLog(): ScenarioLogEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ScenarioLogEntry[]) : [];
  } catch {
    return [];
  }
}

function writeLog(entries: ScenarioLogEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
  } catch {
    /* Storage full or unavailable — fail silently for demo. */
  }
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/** Append a scenario run to the log (FIFO-capped at MAX_ENTRIES). */
export function appendScenarioRun(entry: ScenarioLogEntry): void {
  const log = readLog();
  log.push(entry);
  // FIFO eviction — keep only the most recent MAX_ENTRIES
  writeLog(log.slice(-MAX_ENTRIES));
}

/**
 * Find the most recent past run matching the same scenario signature.
 * Returns null if no prior run exists for this corridor + disruption type.
 */
export function findClosestPastRun(
  corridorId: string,
  disruptionType: string,
): ScenarioLogEntry | null {
  const sig = scenarioSignature(corridorId, disruptionType);
  const log = readLog();
  // Walk backwards (most recent first)
  for (let i = log.length - 1; i >= 0; i--) {
    if (log[i].signature === sig) return log[i];
  }
  return null;
}

/** Return the full log for inspection (dev tools / demo). */
export function getAllRuns(): ScenarioLogEntry[] {
  return readLog();
}

/** Clear the entire log (dev convenience). */
export function clearLog(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* noop */
  }
}
