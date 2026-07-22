import type { Feature, FeatureCollection, Polygon, Point, LineString } from 'geojson';
import type { Corridor, CorridorRisk, Route, Vessel } from '@/types';
import type { NetworkLink } from '@/mocks/data/network';
import type { NetworkModel } from '@/viz/model';
import { tierHexColor, accentHexColor } from '@/viz/palette';
import { cssColor, tierHex } from '@/lib/riskTiers';
import { CORRIDORS } from '@/mocks/data/corridors';

/* ================================================================== */
/* Primary Globe data path (U3 Stage A) — reads the shared model       */
/* ================================================================== */

export interface GlobeGeoJSON {
  facilities: FeatureCollection<Point>;
  corridors: FeatureCollection<Polygon>;
  vessels: FeatureCollection<Point>;
  network: FeatureCollection<LineString>;
  reroute: FeatureCollection<LineString>;
}

/**
 * Assemble all Globe GeoJSON from the shared NetworkModel — the canonical
 * data path after U3 Stage A. Colors resolve through viz/palette hex helpers
 * (tierHexColor / accentHexColor) which output #RRGGBB strings that Mapbox GL
 * JS can parse. (Mapbox rejects CSS Color Level 4 space-separated rgb().)
 * The useMemo in GlobeView depends on theme so colors rebuild on theme flip.
 *
 * Static corridor boundary geometry comes from CORRIDORS (presentation
 * metadata that never changes at runtime); live state (tiers, hazard scores,
 * vessel positions) comes exclusively from the model.
 */
export function buildGlobeGeoJSON(model: NetworkModel): GlobeGeoJSON {
  /* --- Corridor boundary polygons, tinted by live corridor tier --- */
  const riskById = Object.fromEntries(model.risks.map((r) => [r.corridorId, r]));
  const corridors: FeatureCollection<Polygon> = {
    type: 'FeatureCollection',
    features: CORRIDORS.map((c): Feature<Polygon> => {
      const tier = model.corridorTier[c.id] ?? 'optimal';
      const risk = riskById[c.id];
      const ring = [...c.boundary, c.boundary[0]]; // close the ring
      return {
        type: 'Feature',
        properties: {
          corridorId: c.id,
          name: c.name,
          hazardScore: risk?.hazardScore ?? 75,
          color: tierHexColor(tier),
        },
        geometry: { type: 'Polygon', coordinates: [ring] },
      };
    }),
  };

  /* --- Vessel points, coloured by deviation tier or Sodium accent --- */
  const vessels: FeatureCollection<Point> = {
    type: 'FeatureCollection',
    features: model.vessels.map((mv): Feature<Point> => {
      const v = mv.vessel;
      const deviating = !!v.deviation;
      const mag = v.deviation?.magnitude ?? 0;
      // Preserve the two-level deviation colouring: high magnitude → crisis,
      // lower → disruption. Non-deviating vessels use the Sodium accent.
      const color = deviating
        ? tierHexColor(mag > 0.66 ? 'crisis' : 'disruption')
        : accentHexColor();
      return {
        type: 'Feature',
        properties: {
          id: v.id,
          name: v.name,
          class: v.vesselClass,
          corridorId: v.corridorId,
          deviating: deviating ? 1 : 0,
          magnitude: mag,
          color,
        },
        geometry: { type: 'Point', coordinates: [v.lon, v.lat] },
      };
    }),
  };

  /* --- Network lines: sea lanes + pipeline/rail from the shared model --- */
  const network: FeatureCollection<LineString> = {
    type: 'FeatureCollection',
    features: [
      ...model.lanes.map((l): Feature<LineString> => ({
        type: 'Feature',
        properties: { id: l.id, kind: 'sea', label: l.label },
        geometry: { type: 'LineString', coordinates: l.waypoints },
      })),
      ...model.infra.map((p): Feature<LineString> => ({
        type: 'Feature',
        properties: { id: p.id, kind: p.kind, label: p.label },
        geometry: { type: 'LineString', coordinates: p.waypoints },
      })),
    ],
  };

  /* --- Reroute: first sea lane as the marching-dash overlay --- */
  const firstLane = model.lanes[0];
  const reroute: FeatureCollection<LineString> = firstLane
    ? {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            properties: { id: firstLane.id },
            geometry: { type: 'LineString', coordinates: firstLane.waypoints },
          },
        ],
      }
    : { type: 'FeatureCollection', features: [] };

  /* --- Facility context points — refineries, ports, LNG terminals --- */
  const facilities: FeatureCollection<Point> = {
    type: 'FeatureCollection',
    features: model.facilities.map((mf): Feature<Point> => ({
      type: 'Feature',
      properties: {
        id: mf.facility.id,
        short: mf.facility.short,
        type: mf.facility.type,
        corridorId: mf.facility.corridorId ?? '',
        color: tierHexColor(mf.tier),
      },
      geometry: { type: 'Point', coordinates: [mf.facility.lon, mf.facility.lat] },
    })),
  };

  return { facilities, corridors, vessels, network, reroute };
}

/* ================================================================== */
/* Legacy builders — retained for one stage; no longer called by       */
/* GlobeView after the Stage A migration to buildGlobeGeoJSON.         */
/* ================================================================== */

/** @deprecated Use buildGlobeGeoJSON(model).corridors */
export function corridorPolygons(
  corridorList: Corridor[],
  risks: CorridorRisk[],
): FeatureCollection<Polygon> {
  const riskById = Object.fromEntries(risks.map((r) => [r.corridorId, r]));
  return {
    type: 'FeatureCollection',
    features: corridorList.map((c): Feature<Polygon> => {
      const risk = riskById[c.id];
      const tier = risk?.riskTier ?? 'early_friction';
      const ring = [...c.boundary, c.boundary[0]]; // close the ring
      return {
        type: 'Feature',
        properties: {
          corridorId: c.id,
          name: c.name,
          hazardScore: risk?.hazardScore ?? 75,
          color: tierHex(tier),
        },
        geometry: { type: 'Polygon', coordinates: [ring] },
      };
    }),
  };
}

/** @deprecated Use buildGlobeGeoJSON(model).vessels */
export function vesselPoints(vessels: Vessel[]): FeatureCollection<Point> {
  return {
    type: 'FeatureCollection',
    features: vessels.map((v): Feature<Point> => {
      const deviating = !!v.deviation;
      const mag = v.deviation?.magnitude ?? 0;
      // Deviating vessels carry a risk read (heavier deviation = worse tier);
      // steady vessels use the Sodium accent (--c-beacon). Never blue/cyan.
      const color = deviating
        ? tierHex(mag > 0.66 ? 'critical_crisis' : 'significant_disruption')
        : cssColor('--c-beacon');
      return {
        type: 'Feature',
        properties: {
          id: v.id,
          name: v.name,
          class: v.vesselClass,
          deviating: deviating ? 1 : 0,
          magnitude: mag,
          color,
        },
        geometry: { type: 'Point', coordinates: [v.lon, v.lat] },
      };
    }),
  };
}

/**
 * Density points for the Mapbox heatmap layer. Each corridor emits a cluster of
 * jittered points weighted by hazard (more + heavier where more hazardous), so
 * the heatmap renders real geospatial density — not a calendar grid.
 */
export function heatPoints(
  corridorList: Corridor[],
  hazardByCorridor: Record<string, number>,
): FeatureCollection<Point> {
  const features: Feature<Point>[] = [];
  corridorList.forEach((c, ci) => {
    const hazard = hazardByCorridor[c.id] ?? 70;
    const intensity = Math.max(0, Math.min(1, (100 - hazard) / 100)); // higher = more hazardous
    const count = 18 + Math.round(intensity * 46);
    for (let i = 0; i < count; i++) {
      const a = seededAngle(ci * 100 + i);
      const r = seededRadius(ci * 100 + i) * (2.6 + intensity * 3.5);
      features.push({
        type: 'Feature',
        properties: { weight: 0.25 + intensity },
        geometry: {
          type: 'Point',
          coordinates: [c.lon + Math.cos(a) * r, c.lat + Math.sin(a) * r * 0.7],
        },
      });
    }
  });
  return { type: 'FeatureCollection', features };
}

function seededAngle(n: number): number {
  return (Math.sin(n * 12.9898) * 43758.5453 % 1) * Math.PI * 2;
}
function seededRadius(n: number): number {
  const x = Math.sin(n * 78.233) * 12345.678;
  return Math.abs(x - Math.floor(x));
}

/** @deprecated Use buildGlobeGeoJSON(model).reroute */
export function routeLine(route: Route | undefined): FeatureCollection<LineString> {
  if (!route) return { type: 'FeatureCollection', features: [] };
  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        properties: { id: route.id },
        geometry: { type: 'LineString', coordinates: route.path },
      },
    ],
  };
}

/**
 * ALL network lines — every sea route plus every pipeline/rail link — as one
 * FeatureCollection, tagged by `kind` so the globe can style each type
 * distinctly. Fixes the prior bug where only routes[0] was ever rendered.
 *
 * @deprecated Use buildGlobeGeoJSON(model).network
 */
export function networkLines(
  routes: Route[],
  links: NetworkLink[],
): FeatureCollection<LineString> {
  const routeFeatures: Feature<LineString>[] = routes.map((r) => ({
    type: 'Feature',
    properties: { id: r.id, kind: r.kind, label: r.label },
    geometry: { type: 'LineString', coordinates: r.path },
  }));
  const linkFeatures: Feature<LineString>[] = links.map((l) => ({
    type: 'Feature',
    properties: { id: l.id, kind: l.kind, label: l.label },
    geometry: { type: 'LineString', coordinates: l.path },
  }));
  return { type: 'FeatureCollection', features: [...routeFeatures, ...linkFeatures] };
}

/** Small labelled markers (origin/destination) for a route. */
export function routeEndpoints(route: Route | undefined): FeatureCollection<Point> {
  if (!route || route.path.length < 2) return { type: 'FeatureCollection', features: [] };
  const first = route.path[0];
  const last = route.path[route.path.length - 1];
  return {
    type: 'FeatureCollection',
    features: [
      { type: 'Feature', properties: { role: 'origin', label: route.origin }, geometry: { type: 'Point', coordinates: first } },
      { type: 'Feature', properties: { role: 'dest', label: route.destination }, geometry: { type: 'Point', coordinates: last } },
    ],
  };
}
