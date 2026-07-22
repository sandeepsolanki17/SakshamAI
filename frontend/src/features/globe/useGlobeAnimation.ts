import { useEffect, useRef } from 'react';
import type { Map as MapboxMap } from 'mapbox-gl';
import type { MapRef } from 'react-map-gl';

// Dash sequences cycled to make the reroute line "march".
const DASH_SEQUENCE: number[][] = [
  [0, 4, 3], [0.5, 4, 2.5], [1, 4, 2], [1.5, 4, 1.5],
  [2, 4, 1], [2.5, 4, 0.5], [3, 4, 0], [0, 0.5, 3, 3.5],
];

interface Options {
  /** The raw Mapbox instance — used for paint-property changes only. */
  rawMap: React.RefObject<MapboxMap | null>;
  reduced: boolean;
  interacting: () => boolean;
  hasReroute: () => boolean;
  /** When true, auto-rotation pauses (entity is focused). */
  entityFocused: boolean;
}

/**
 * Single rAF loop driving: globe auto-rotation (pauses on interaction
 * and entity focus), deviating-vessel pulse, and the marching reroute dash.
 * Fully disabled under reduced motion (globe holds still, glow/dash render
 * static).
 *
 * ## Why two refs?
 * `rmlRef` is the react-map-gl `MapRef` whose `.getMap()` returns a
 * state-aware proxy. Camera changes (auto-rotation) MUST go through this
 * proxy so react-map-gl's internal view-state tracker stays in sync.
 * Calling the raw `mapbox-gl` `map.setCenter()` directly causes the
 * tracker to desync, making user drag / click / zoom fights the loop.
 *
 * `rawMap` is the underlying Mapbox GL instance used only for
 * `setPaintProperty` / `getLayer` — calls that don't affect view state.
 */
export function useGlobeAnimation(rmlRef: React.RefObject<MapRef | null>, opts: Options) {
  const raf = useRef<number>();
  const optsRef = useRef(opts);
  optsRef.current = opts;

  useEffect(() => {
    let frame = 0;
    const tick = () => {
      const rml = rmlRef.current;
      const raw = optsRef.current.rawMap.current;
      const { reduced, interacting, hasReroute, entityFocused } = optsRef.current;
      if (rml && raw && raw.isStyleLoaded()) {
        // Auto-rotate — pauses on user interaction AND entity focus
        if (!reduced && !interacting() && !entityFocused) {
          const c = raw.getCenter();
          c.lng = ((c.lng + 0.02 + 540) % 360) - 180;
          rml.getMap().setCenter(c);
        }
        // Pulse the deviating-vessel glow (paint-only, no view-state)
        if (raw.getLayer('vessels-glow')) {
          const t = reduced ? 0.5 : (Math.sin(frame / 18) + 1) / 2;
          raw.setPaintProperty('vessels-glow', 'circle-radius', 12 + t * 12);
          raw.setPaintProperty('vessels-glow', 'circle-opacity', 0.35 * (1 - t));
        }
        // March the reroute dash (paint-only)
        if (!reduced && hasReroute() && raw.getLayer('reroute-line')) {
          const step = Math.floor(frame / 4) % DASH_SEQUENCE.length;
          raw.setPaintProperty('reroute-line', 'line-dasharray', DASH_SEQUENCE[step]);
        }
      }
      frame += 1;
      raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => {
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [rmlRef]);
}
