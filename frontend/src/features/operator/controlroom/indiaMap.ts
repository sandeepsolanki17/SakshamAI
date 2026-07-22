// India map geometry for the Control Room network card + heatmap drill-down.
// The outline and every facility node are projected through the SAME linear
// projection, so nodes always sit correctly relative to the coastline regardless
// of the viewBox. Coarse-but-recognizable — this is a schematic command map, not
// a survey chart.

export const MAP_W = 300;
export const MAP_H = 360;

// Projection bounds (deg). Slight padding around mainland India.
const LON_MIN = 67.5;
const LON_MAX = 98;
const LAT_MIN = 6.5;
const LAT_MAX = 37.5;

export interface XY {
  x: number;
  y: number;
}

/** Linear equirectangular projection into the map viewBox. */
export function project(lon: number, lat: number): XY {
  const x = ((lon - LON_MIN) / (LON_MAX - LON_MIN)) * MAP_W;
  const y = ((LAT_MAX - lat) / (LAT_MAX - LAT_MIN)) * MAP_H;
  return { x, y };
}

// Coarse India boundary, clockwise from the northern tip. [lon, lat] pairs.
const INDIA_BOUNDARY: Array<[number, number]> = [
  [77.0, 35.2], [78.9, 34.4], [79.6, 33.0], [80.4, 30.6], [81.6, 30.4],
  [83.2, 29.1], [85.2, 28.1], [88.1, 27.2], [89.6, 26.7], [92.0, 27.6],
  [95.4, 27.1], [97.4, 28.3], [96.6, 27.0], [97.1, 25.0], [94.5, 24.1],
  [93.4, 24.0], [92.5, 22.0], [91.8, 22.6], [91.0, 23.7], [89.1, 22.1],
  [88.0, 21.6], [87.0, 20.8], [85.1, 19.5], [83.5, 18.0], [82.0, 16.8],
  [80.3, 15.9], [80.2, 13.0], [79.8, 10.3], [79.3, 9.5], [77.5, 8.1],
  [76.5, 8.9], [75.8, 11.5], [74.8, 13.0], [73.8, 15.5], [72.8, 18.5],
  [72.6, 20.5], [72.9, 21.5], [70.0, 20.8], [69.0, 22.3], [68.2, 23.7],
  [70.5, 24.3], [71.0, 24.7], [70.8, 27.7], [73.0, 30.0], [74.5, 32.5],
  [75.6, 34.0],
];

/** India outline as an SVG path string in viewBox coordinates. */
export const INDIA_PATH: string =
  INDIA_BOUNDARY.map(([lon, lat], i) => {
    const { x, y } = project(lon, lat);
    return `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`;
  }).join(' ') + ' Z';

/**
 * Schematic supply links between facilities, drawn on the network card. `sea`
 * links are inbound approaches (bowed out to sea), `pipeline` links follow the
 * real onshore corridors. Endpoints reference facility ids.
 */
export interface MapLink {
  id: string;
  from: string;
  to: string;
  kind: 'sea' | 'pipeline' | 'rail';
}

export const MAP_LINKS: MapLink[] = [
  { id: 'l-kandla-jamnagar', from: 'kandla', to: 'jamnagar', kind: 'pipeline' },
  { id: 'l-mundra-vadinar', from: 'mundra', to: 'vadinar', kind: 'pipeline' },
  { id: 'l-jamnagar-koyali', from: 'jamnagar', to: 'koyali', kind: 'pipeline' },
  { id: 'l-koyali-mathura', from: 'koyali', to: 'mathura', kind: 'pipeline' },
  { id: 'l-mathura-panipat', from: 'mathura', to: 'panipat', kind: 'pipeline' },
  { id: 'l-paradip-haldia', from: 'paradip-port', to: 'haldia', kind: 'pipeline' },
  { id: 'l-paradip-barauni', from: 'paradip', to: 'barauni', kind: 'rail' },
  { id: 'l-visakh', from: 'visakh-port', to: 'visakh', kind: 'pipeline' },
  { id: 'l-chennai-manali', from: 'chennai-port', to: 'manali', kind: 'pipeline' },
  { id: 'l-kochi', from: 'kochi-lng', to: 'kochi', kind: 'pipeline' },
  { id: 'l-jnpt-mumbai', from: 'jnpt', to: 'mumbai-bpcl', kind: 'pipeline' },
  { id: 'l-dahej-koyali', from: 'dahej-lng', to: 'koyali', kind: 'pipeline' },
];
