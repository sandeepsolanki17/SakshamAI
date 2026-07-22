import type { RiskTier, UserRole } from '@/types';

/**
 * Workflow spine — cross-role collaboration threads.
 *
 * A thread is one operational issue moving through the chain:
 * Operator detects → requests assessment → Analyst investigates → submits
 * findings → Executive approves/rejects → Logistics executes → Operator
 * monitors → resolved.
 *
 * Frontend-only demo device: state lives in a Zustand store seeded from
 * seed.ts and persisted to sessionStorage so a demo walk-through survives
 * role switching. No API contract is touched.
 */

export type WorkflowStage =
  | 'detected'
  | 'assessment_requested'
  | 'under_analysis'
  | 'findings_submitted'
  | 'approved'
  | 'rejected'
  | 'executing'
  | 'resolved';

export type ThreadPriority = 'critical' | 'high' | 'routine';

/** One entry in a thread's audit trail — rendered by ThreadTimeline. */
export interface ThreadEvent {
  stage: WorkflowStage;
  /** Role that performed the transition. */
  by: UserRole;
  /** Actor display name (from the seeded role identities). */
  actor: string;
  at: string; // ISO
  note?: string;
}

export interface WorkflowThread {
  id: string;
  priority: ThreadPriority;
  /** Short incident title, e.g. "VLCC speed collapse — Hormuz approach". */
  incident: string;
  /** What the system recommends doing about it. */
  recommendation: string;
  /** Model confidence in the recommendation, 0–100. Simulated. */
  confidence: number;
  /** Plain-language basis for the confidence figure. Simulated. */
  reasoning: string;
  /** Statement of operational impact if unaddressed. Simulated. */
  impact: string;
  stage: WorkflowStage;
  /** Analyst identity once an assessment is underway. */
  assignedAnalyst?: string;
  /** ETA for the current stage to complete (ISO), when meaningful. */
  stageEta?: string;
  /** Links into the live simulation. */
  corridorId?: string;
  routeId?: string;
  vesselId?: string;
  riskTier?: RiskTier;
  createdAt: string;
  events: ThreadEvent[];
}

/** Stage → the single role that owns acting on it. */
export const STAGE_OWNER: Record<WorkflowStage, UserRole> = {
  detected: 'control_room',
  assessment_requested: 'policy_analyst',
  under_analysis: 'policy_analyst',
  findings_submitted: 'executive',
  approved: 'logistics',
  rejected: 'control_room',
  executing: 'logistics',
  resolved: 'control_room',
};

export const STAGE_LABEL: Record<WorkflowStage, string> = {
  detected: 'Detected',
  assessment_requested: 'Assessment requested',
  under_analysis: 'Under analysis',
  findings_submitted: 'Awaiting decision',
  approved: 'Approved',
  rejected: 'Rejected',
  executing: 'Executing',
  resolved: 'Resolved',
};

/** True when the stage sits with the given role's inbox. */
export function stageOwnedBy(stage: WorkflowStage, role: UserRole): boolean {
  return STAGE_OWNER[stage] === role;
}
