import { create } from 'zustand';
import { ROUTES } from '@/mocks/data/routes';

/* ------------------------------------------------------------------ */
/* Globe entity selection — unified model for all interactive layers   */
/* ------------------------------------------------------------------ */

export type GlobeEntityType = 'vessel' | 'facility' | 'corridor';

export interface GlobeEntity {
  type: GlobeEntityType;
  id: string;
}

/* ------------------------------------------------------------------ */

interface SelectionState {
  /* Legacy per-dashboard selections (untouched — other views depend on these) */
  routeId: string;
  plantId: string | null;
  vesselId: string | null;
  setRoute: (id: string) => void;
  setPlant: (id: string | null) => void;
  setVessel: (id: string | null) => void;

  /* Unified Globe entity (Stage C) */
  globeEntity: GlobeEntity | null;
  setGlobeEntity: (entity: GlobeEntity | null) => void;
}

export const useSelectionStore = create<SelectionState>((set) => ({
  routeId: ROUTES[0].id,
  plantId: null,
  vesselId: null,
  setRoute: (routeId) => set({ routeId }),
  setPlant: (plantId) => set({ plantId }),
  setVessel: (vesselId) => set({ vesselId }),

  globeEntity: null,
  setGlobeEntity: (globeEntity) => set({ globeEntity }),
}));
