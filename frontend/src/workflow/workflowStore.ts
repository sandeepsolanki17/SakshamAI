import { create } from 'zustand';
import type { UserRole } from '@/types';
import type { ThreadEvent, WorkflowStage, WorkflowThread } from './types';
import { STAGE_OWNER } from './types';
import { seedThreads } from './seed';

/**
 * Workflow store — the cross-role collaboration spine. Client-side only;
 * persisted to sessionStorage so a demo walk-through (switching roles)
 * keeps thread state. Cleared on browser restart, reseeded on first read.
 */

const STORAGE_KEY = 'saksham-workflow-v1';

function load(): WorkflowThread[] | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as WorkflowThread[]) : null;
  } catch {
    return null;
  }
}

function persist(threads: WorkflowThread[]) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(threads));
  } catch {
    /* storage unavailable — demo continues in-memory */
  }
}

/** Actor display names per role (matches src/auth/roles.ts identities). */
const ACTOR: Record<UserRole, string> = {
  control_room: 'K. Rao',
  policy_analyst: 'Dr. S. Menon',
  executive: 'R. Iyer',
  logistics: 'A. Fernandes',
  refinery_manager: 'S. Pillai',
};

interface WorkflowState {
  threads: WorkflowThread[];

  /** Advance a thread to a new stage, appending to its audit trail. */
  advance: (threadId: string, stage: WorkflowStage, by: UserRole, note?: string) => void;

  // Named transitions — thin wrappers so call sites read as intent.
  requestAssessment: (threadId: string, note?: string) => void;
  beginAnalysis: (threadId: string) => void;
  submitFindings: (threadId: string, note?: string) => void;
  approve: (threadId: string, note?: string) => void;
  reject: (threadId: string, note?: string) => void;
  dispatch: (threadId: string) => void;
  resolve: (threadId: string, note?: string) => void;

  // Selectors
  forRole: (role: UserRole) => WorkflowThread[];
  inboxCount: (role: UserRole) => number;
  byId: (id: string) => WorkflowThread | undefined;
  recentDecisions: () => WorkflowThread[];
}

export const useWorkflowStore = create<WorkflowState>((set, get) => ({
  threads: load() ?? seedThreads(),

  advance: (threadId, stage, by, note) =>
    set((s) => {
      const threads = s.threads.map((t) => {
        if (t.id !== threadId) return t;
        const event: ThreadEvent = {
          stage,
          by,
          actor: ACTOR[by],
          at: new Date().toISOString(),
          ...(note ? { note } : {}),
        };
        return { ...t, stage, events: [...t.events, event] };
      });
      persist(threads);
      return { threads };
    }),

  requestAssessment: (id, note) => get().advance(id, 'assessment_requested', 'control_room', note),
  beginAnalysis: (id) => get().advance(id, 'under_analysis', 'policy_analyst'),
  submitFindings: (id, note) => get().advance(id, 'findings_submitted', 'policy_analyst', note),
  approve: (id, note) => get().advance(id, 'approved', 'executive', note),
  reject: (id, note) => get().advance(id, 'rejected', 'executive', note),
  dispatch: (id) => get().advance(id, 'executing', 'logistics'),
  resolve: (id, note) => get().advance(id, 'resolved', 'control_room', note),

  /** Threads relevant to a role: everything it owns now, plus anything it touched. */
  forRole: (role) =>
    get().threads.filter(
      (t) =>
        STAGE_OWNER[t.stage] === role ||
        t.events.some((e) => e.by === role) ||
        role === 'control_room', // the Operator watches every thread
    ),

  /** Items actively sitting with this role (nav badge count). */
  inboxCount: (role) =>
    get().threads.filter((t) => STAGE_OWNER[t.stage] === role && t.stage !== 'resolved').length,

  byId: (id) => get().threads.find((t) => t.id === id),

  /** Executive decisions, newest first — feeds the Assistant's Recent Decisions block. */
  recentDecisions: () =>
    get()
      .threads.filter((t) => t.events.some((e) => e.stage === 'approved' || e.stage === 'rejected'))
      .sort((a, b) => {
        const at = (t: WorkflowThread) =>
          t.events.filter((e) => e.stage === 'approved' || e.stage === 'rejected').at(-1)?.at ?? '';
        return at(b).localeCompare(at(a));
      }),
}));
