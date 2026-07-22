import type { LonLat } from './data/india-coast';
import { ANDAMAN_NICOBAR, INDIA_MAINLAND, LAKSHADWEEP, NEIGHBOR_COASTS, SRI_LANKA } from './data/india-coast';

/**
 * viz/geo — projections and geometry builders shared by every visualization
 * surface. All schematic (SVG) surfaces render the SAME region through the
 * same projection; Mapbox surfaces consume the same waypoint data as lon/lat.
 */

/* ------------------------------------------------------------------ */
/* Projection                                                          */
/* ------------------------------------------------------------------ */

export interface Projection {
  w: number;
  h: number;
  toXY: (lon: number, lat: number) => { x: number; y: number };
}

/**
 * The national scene region: mainland India as the subject with enough ocean
 * west and south-east for the SLOC approach lanes to enter frame along
 * believable navigational tracks.
 */
export const SCENE_REGION = { lonMin: 60.5, lonMax: 99.5, latMin: 3.5, latMax: 37.5 };
export const SCENE_W = 420;
export const SCENE_H = 400;

export function makeProjection(
  bounds = SCENE_REGION,
  w = SCENE_W,
  h = SCENE_H,
): Projection {
  return {
    w,
    h,
    toXY: (lon, lat) => ({
      x: ((lon - bounds.lonMin) / (bounds.lonMax - bounds.lonMin)) * w,
      y: ((bounds.latMax - lat) / (bounds.latMax - bounds.latMin)) * h,
    }),
  };
}

/* ------------------------------------------------------------------ */
/* Path helpers                                                        */
/* ------------------------------------------------------------------ */

/** Polyline of [lon,lat] → SVG path string through a projection. */
export function coastPath(ring: LonLat[], p: Projection, close = true): string {
  const d = ring
    .map(([lon, lat], i) => {
      const { x, y } = p.toXY(lon, lat);
      return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join('');
  return close ? `${d}Z` : d;
}

/**
 * Catmull-Rom → cubic Bézier SVG path through waypoints. This is what kills
 * the hand-ruled look: lanes, pipelines and rail all flow through their
 * waypoints as natural curves.
 */
export function smoothPath(points: Array<{ x: number; y: number }>): string {
  if (points.length < 2) return '';
  if (points.length === 2)
    return `M${points[0].x.toFixed(1)},${points[0].y.toFixed(1)} L${points[1].x.toFixed(1)},${points[1].y.toFixed(1)}`;
  let d = `M${points[0].x.toFixed(1)},${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];
    const c1x = p1.x + (p2.x - p0.x) / 6;
    const c1y = p1.y + (p2.y - p0.y) / 6;
    const c2x = p2.x - (p3.x - p1.x) / 6;
    const c2y = p2.y - (p3.y - p1.y) / 6;
    d += `C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${p2.x.toFixed(1)},${p2.y.toFixed(1)}`;
  }
  return d;
}

/** Project lon/lat waypoints then smooth them. */
export function smoothGeoPath(waypoints: LonLat[], p: Projection): string {
  return smoothPath(waypoints.map(([lon, lat]) => p.toXY(lon, lat)));
}

/** Point at parameter t (0–1) along projected waypoints (linear between). */
export function pointAlong(
  waypoints: LonLat[],
  p: Projection,
  t: number,
): { x: number; y: number; angle: number } {
  const pts = waypoints.map(([lon, lat]) => p.toXY(lon, lat));
  const segs: number[] = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const len = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
    segs.push(len);
    total += len;
  }
  let target = Math.max(0, Math.min(1, t)) * total;
  for (let i = 0; i < segs.length; i++) {
    if (target <= segs[i] || i === segs.length - 1) {
      const f = segs[i] === 0 ? 0 : target / segs[i];
      const a = pts[i];
      const b = pts[i + 1];
      return {
        x: a.x + (b.x - a.x) * f,
        y: a.y + (b.y - a.y) * f,
        angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI,
      };
    }
    target -= segs[i];
  }
  const last = pts[pts.length - 1];
  return { x: last.x, y: last.y, angle: 0 };
}

/* ------------------------------------------------------------------ */
/* Static geometry — coasts                                            */
/* ------------------------------------------------------------------ */

export const COASTS = {
  india: INDIA_MAINLAND,
  sriLanka: SRI_LANKA,
  neighbors: NEIGHBOR_COASTS,
  andamanNicobar: ANDAMAN_NICOBAR,
  lakshadweep: LAKSHADWEEP,
};

/* ------------------------------------------------------------------ */
/* Shipping lanes — navigational approach tracks per corridor           */
/* ------------------------------------------------------------------ */

/**
 * SLOC approach lanes into the Indian coast. Waypoints follow believable
 * navigational tracks (presentation metadata, [lon,lat]); each lane carries
 * the live tier of the corridor it serves. Terminal points land on real
 * port positions.
 */
export interface LaneDef {
  id: string;
  corridorId: string;
  label: string;
  waypoints: LonLat[];
}

export const LANES: LaneDef[] = [
  {
    id: 'lane-hormuz',
    corridorId: 'hormuz',
    label: 'Hormuz → Jamnagar',
    // Gulf of Oman exit → across the Arabian Sea → Gulf of Kutch approach.
    waypoints: [
      [61.0, 24.4], [63.8, 23.6], [66.6, 22.9], [68.6, 22.55], [69.7, 22.45],
    ],
  },
  {
    id: 'lane-redsea',
    corridorId: 'red_sea',
    label: 'Bab-el-Mandeb → West Coast',
    // Gulf of Aden exit → Arabian Sea crossing → Mumbai approach.
    waypoints: [
      [60.8, 13.2], [64.6, 14.9], [68.4, 17.1], [71.2, 18.4], [72.75, 18.9],
    ],
  },
  {
    id: 'lane-malacca',
    corridorId: 'malacca',
    label: 'Malacca → East Coast',
    // Malacca west exit → Bay of Bengal → Chennai/Paradip approaches.
    waypoints: [
      [96.5, 5.2], [92.8, 7.6], [88.6, 11.4], [84.6, 15.0], [83.4, 17.5],
    ],
  },
  {
    id: 'lane-arabian',
    corridorId: 'arabian_sea',
    label: 'Arabian Sea coastal lane',
    // Southbound coastal shipping lane along the west coast to Kochi —
    // offshore the whole way (clear of the Kathiawar peninsula).
    waypoints: [
      [68.8, 21.3], [70.6, 19.6], [71.9, 17.6], [72.9, 14.6], [74.8, 11.2], [76.05, 9.9],
    ],
  },
];

/* ------------------------------------------------------------------ */
/* Onshore infrastructure paths                                        */
/* ------------------------------------------------------------------ */

/**
 * Pipeline trunk paths [lon,lat] — multi-point inland routes that bend with
 * geography rather than point-to-point bows. Endpoints sit on real facility
 * coordinates; intermediate waypoints are presentation metadata.
 */
export interface InfraPathDef {
  id: string;
  kind: 'pipeline' | 'rail';
  label: string;
  waypoints: LonLat[];
}

export const INFRA_PATHS: InfraPathDef[] = [
  {
    id: 'pl-west-north',
    kind: 'pipeline',
    label: 'Jamnagar–Koyali–Mathura–Panipat trunk',
    waypoints: [
      [70.05, 22.47], [71.3, 22.5], [72.6, 22.3], [73.15, 23.05], [73.6, 24.6],
      [75.2, 26.4], [77.0, 27.35], [77.7, 28.4], [76.97, 29.39],
    ],
  },
  {
    id: 'pl-kandla-spur',
    kind: 'pipeline',
    label: 'Kandla–Jamnagar spur',
    waypoints: [[70.22, 23.03], [70.4, 22.8], [70.05, 22.47]],
  },
  {
    id: 'pl-mundra-vadinar',
    kind: 'pipeline',
    label: 'Mundra–Vadinar link',
    waypoints: [[69.7, 22.84], [69.6, 22.6], [69.7, 22.37]],
  },
  {
    id: 'pl-dahej-koyali',
    kind: 'pipeline',
    label: 'Dahej LNG–Koyali feed',
    waypoints: [[72.55, 21.7], [72.9, 22.3], [73.15, 23.05]],
  },
  {
    id: 'pl-jnpt-mumbai',
    kind: 'pipeline',
    label: 'JNPT–Mumbai refinery link',
    waypoints: [[72.95, 18.95], [72.89, 19.02]],
  },
  {
    id: 'pl-east-trunk',
    kind: 'pipeline',
    label: 'Paradip–Haldia coastal trunk',
    waypoints: [[86.61, 20.27], [86.9, 20.9], [87.55, 21.6], [88.06, 22.03]],
  },
  {
    id: 'pl-visakh',
    kind: 'pipeline',
    label: 'Visakh port–refinery link',
    waypoints: [[83.29, 17.69], [83.22, 17.73]],
  },
  {
    id: 'pl-chennai',
    kind: 'pipeline',
    label: 'Chennai port–Manali link',
    waypoints: [[80.3, 13.08], [80.26, 13.17]],
  },
  {
    id: 'pl-kochi',
    kind: 'pipeline',
    label: 'Kochi LNG–refinery link',
    waypoints: [[76.15, 9.95], [76.3, 9.97]],
  },
  {
    id: 'rail-paradip-barauni',
    kind: 'rail',
    label: 'Paradip–Barauni rake corridor',
    waypoints: [
      [86.61, 20.27], [85.8, 21.5], [85.9, 23.2], [86.15, 24.5], [85.98, 25.47],
    ],
  },
];
