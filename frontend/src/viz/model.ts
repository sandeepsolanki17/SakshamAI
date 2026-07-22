import { useMemo } from 'react';
import { useCorridorRisks, useVessels } from '@/hooks/queries';
import { FACILITIES, STATUS_LABEL, type Facility } from '@/mocks/data/facilities';
import { CORRIDORS } from '@/mocks/data/corridors';
import { LANES, INFRA_PATHS, type LaneDef, type InfraPathDef } from './geo';
import { RISK_TO_TIER, STATUS_TO_TIER, type TierKey } from './palette';
import type { CorridorRisk, Vessel } from '@/types';

/**
 * viz/model — THE visualization data model. Every surface (Landing preview,
 * Operator Board, Globe, Heatmap) consumes this one assembled NetworkModel;
 * none reads directly. Add a vessel, facility or corridor to the
 * simulation and every surface picks it up with zero page changes, because
 * pages only declare which layers to show — the model carries the entities.
 */

export interface ModelFacility {
  facility: Facility;
  tier: TierKey;
  statusLabel: string;
}

export interface ModelLane extends LaneDef {
  tier: TierKey;
  hazardScore: number | null;
  corridorName: string;
}

export interface ModelVessel {
  vessel: Vessel;
  tier: TierKey;
  /** Lane the vessel renders on (by corridor), and its position along it. */
  laneId: string | null;
  /** 0–1 progress along the lane — deterministic per vessel, advanced by the clock. */
  laneT: number;
}

export interface NetworkModel {
  facilities: ModelFacility[];
  lanes: ModelLane[];
  infra: InfraPathDef[];
  vessels: ModelVessel[];
  risks: CorridorRisk[];
  /** corridorId → tier for anything else that needs corridor posture. */
  corridorTier: Record<string, TierKey>;
}

/** Deterministic 0–1 hash per vessel id — stable starting positions. */
function seedT(id: string): number {
  let h = 0;
  for (let i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) % 9973;
  return h / 9973;
}

export function useNetworkModel(): NetworkModel {
  const risks = useCorridorRisks();
  const vessels = useVessels();

  return useMemo(() => {
    const riskList = risks.data ?? [];
    const corridorTier: Record<string, TierKey> = {};
    CORRIDORS.forEach((c) => {
      const r = riskList.find((x) => x.corridorId === c.id);
      corridorTier[c.id] = r ? RISK_TO_TIER[r.riskTier] ?? 'optimal' : 'optimal';
    });

    const lanes: ModelLane[] = LANES.map((l) => {
      const r = riskList.find((x) => x.corridorId === l.corridorId);
      return {
        ...l,
        tier: corridorTier[l.corridorId] ?? 'optimal',
        hazardScore: r?.hazardScore ?? null,
        corridorName: r?.name ?? l.label,
      };
    });

    const laneByCorridor = new Map(LANES.map((l) => [l.corridorId, l.id]));

    const modelVessels: ModelVessel[] = (vessels.data ?? []).map((v) => ({
      vessel: v,
      tier: v.deviation ? 'disruption' : 'optimal',
      laneId: laneByCorridor.get(v.corridorId) ?? null,
      laneT: seedT(v.id),
    }));

    const facilities: ModelFacility[] = FACILITIES.map((f) => ({
      facility: f,
      tier: STATUS_TO_TIER[f.status],
      statusLabel: STATUS_LABEL[f.status],
    }));

    return { facilities, lanes, infra: INFRA_PATHS, vessels: modelVessels, risks: riskList, corridorTier };
  }, [risks.data, vessels.data]);
}
