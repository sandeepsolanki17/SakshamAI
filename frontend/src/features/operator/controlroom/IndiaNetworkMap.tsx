import { SvgNetworkScene } from '@/viz/SvgNetworkScene';
import type { Facility } from '@/mocks/data/facilities';

/**
 * India network map — now a thin mounting of the shared visualization engine
 * (viz/SvgNetworkScene): real Natural Earth coastline, layered geographic
 * base, smoothed lanes/pipelines/rail, live vessels underway, incident
 * focus. Props contract unchanged so OperatorPortal / HeatmapDrilldown are
 * untouched consumers.
 */
export function IndiaNetworkMap({
  onDrill,
  activeId,
  focusCorridorId,
}: {
  onDrill: (facility: Facility, origin: { x: number; y: number }) => void;
  activeId?: string | null;
  /** Dim everything except this corridor (Decision Queue incident focus). */
  focusCorridorId?: string | null;
}) {
  return (
    <SvgNetworkScene
      mode="interactive"
      focusCorridorId={focusCorridorId ?? null}
      activeFacilityId={activeId ?? null}
      onFacilityClick={onDrill}
    />
  );
}
