import type { RiskTier } from '@/types';

/** A live snapshot of platform state the assistant reasons over. */
export interface AssistantContext {
  updatedAt: string;
  national: { avgHazard: number; worst: { name: string; score: number; tier: RiskTier } };
  corridors: Array<{
    id: string;
    name: string;
    hazardScore: number;
    riskTier: RiskTier;
    vesselsAffected: number;
  }>;
  alerts: {
    total: number;
    critical: number;
    warning: number;
    degraded: boolean;
    recent: Array<{ title: string; severity: string; degraded?: boolean }>;
  };
  vessels: {
    tracked: number;
    deviating: number;
    top: Array<{ name: string; vesselClass: string; corridor: string; type: string; magnitude: number }>;
  };
  spr: { daysCover: number; targetDays: number };
  recommendation: {
    corridor: string;
    plantName: string;
    headline: string;
    topOption?: { crudeName: string; source: string; matchScore: number; etaDays: number };
  } | null;
  plants: Array<{ name: string; bufferDays: number }>;
}

export interface AssistantChip {
  label: string;
  value: string;
  tone?: 'ok' | 'warn' | 'crit' | 'info';
}

export interface AssistantAnswer {
  text: string;
  chips?: AssistantChip[];
  followups?: string[];
}
