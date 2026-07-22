import { useCallback, useEffect, useRef } from 'react';
import type { MapRef } from 'react-map-gl';
import type { GlobeEntity } from '@/store/selectionStore';
import type { NetworkModel } from '@/viz/model';
import { CORRIDORS } from '@/mocks/data/corridors';
import type { LngLatBoundsLike } from 'mapbox-gl';

/* ------------------------------------------------------------------ */
/* Operational zoom targets — deliberately modest to preserve context  */
/* ------------------------------------------------------------------ */

const VESSEL_MIN_ZOOM = 3.5;
const FACILITY_MIN_ZOOM = 4.2;
const CORRIDOR_MAX_ZOOM = 5;
const CORRIDOR_PADDING = 80;

/** Shared transition timing — ease-in-out, interruptible. */
const EASE_IN_OUT = (t: number) => t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
const TRANSITION = { essential: false as const, easing: EASE_IN_OUT };

/* ------------------------------------------------------------------ */
/* Hook                                                                */
/* ------------------------------------------------------------------ */

interface CameraOptions {
  model: NetworkModel;
  reduced: boolean;
}

/**
 * Operational camera controller — smooth, interruptible focus transitions.
 *
 * All camera commands go through the react-map-gl `MapRef` proxy so the
 * internal view-state tracker stays in sync.  `essential: false` lets
 * Mapbox cancel any in-flight transition when the user drags or zooms.
 *
 * ## Design constraints
 * - Never rotate, spin, or change bearing/pitch
 * - Never queue animations — new selection cancels previous
 * - Clearing selection leaves camera in place
 * - Future Replay mode can call `focusEntity` without modification
 */
export function useOperationalCamera(
  mapRef: React.RefObject<MapRef | null>,
  entity: GlobeEntity | null,
  opts: CameraOptions,
) {
  const optsRef = useRef(opts);
  optsRef.current = opts;
  const prevEntity = useRef<GlobeEntity | null>(null);

  const focusEntity = useCallback(
    (target: GlobeEntity | null) => {
      const map = mapRef.current;
      if (!map || !target || optsRef.current.reduced) return;

      const { model } = optsRef.current;

      switch (target.type) {
        case 'vessel': {
          const mv = model.vessels.find((v) => v.vessel.id === target.id);
          if (!mv) return;
          const currentZoom = map.getMap().getZoom();
          map.getMap().flyTo({
            center: [mv.vessel.lon, mv.vessel.lat],
            zoom: Math.max(currentZoom, VESSEL_MIN_ZOOM),
            duration: 1000,
            ...TRANSITION,
          });
          break;
        }

        case 'facility': {
          const mf = model.facilities.find((f) => f.facility.id === target.id);
          if (!mf) return;
          const currentZoom = map.getMap().getZoom();
          map.getMap().flyTo({
            center: [mf.facility.lon, mf.facility.lat],
            zoom: Math.max(currentZoom, FACILITY_MIN_ZOOM),
            duration: 1000,
            ...TRANSITION,
          });
          break;
        }

        case 'corridor': {
          const corridor = CORRIDORS.find((c) => c.id === target.id);
          if (!corridor || corridor.boundary.length < 2) return;
          // Calculate bounds from boundary polygon
          let minLng = Infinity, minLat = Infinity, maxLng = -Infinity, maxLat = -Infinity;
          for (const [lng, lat] of corridor.boundary) {
            if (lng < minLng) minLng = lng;
            if (lng > maxLng) maxLng = lng;
            if (lat < minLat) minLat = lat;
            if (lat > maxLat) maxLat = lat;
          }
          const bounds: LngLatBoundsLike = [[minLng, minLat], [maxLng, maxLat]];
          map.getMap().fitBounds(bounds, {
            padding: CORRIDOR_PADDING,
            maxZoom: CORRIDOR_MAX_ZOOM,
            duration: 1200,
            ...TRANSITION,
          });
          break;
        }
      }
    },
    [mapRef],
  );

  // React to entity changes — focus on new selection, skip on clear
  useEffect(() => {
    const prev = prevEntity.current;
    prevEntity.current = entity;

    // Skip if clearing (camera stays) or same entity re-selected
    if (!entity) return;
    if (prev && prev.type === entity.type && prev.id === entity.id) return;

    focusEntity(entity);
  }, [entity, focusEntity]);

  return { focusEntity };
}
