import type { RouteKind } from '@/types';

export interface NetworkLink {
  id: string;
  label: string;
  kind: RouteKind;
  path: Array<[number, number]>;
}

/**
 * On-shore infrastructure links shown on the globe alongside sea lanes:
 * major Indian crude/product pipelines and a representative rail rake corridor.
 * Kept separate from ROUTES so the operator route selector stays sea-only.
 */
export const NETWORK_LINKS: NetworkLink[] = [
  {
    id: 'pipe-hvj',
    label: 'Hazira–Vijaipur–Jagdishpur (HVJ)',
    kind: 'pipeline',
    path: [
      [72.63, 21.12], // Hazira
      [74.6, 23.2],
      [77.72, 25.0], // Vijaipur
      [79.9, 25.9],
      [81.62, 26.62], // Jagdishpur
    ],
  },
  {
    id: 'pipe-salaya-mathura',
    label: 'Salaya–Mathura crude pipeline',
    kind: 'pipeline',
    path: [
      [69.6, 22.32], // Salaya
      [72.0, 24.0],
      [74.6, 25.8],
      [77.68, 27.49], // Mathura
    ],
  },
  {
    id: 'pipe-paradip-haldia',
    label: 'Paradip–Haldia–Durgapur pipeline',
    kind: 'pipeline',
    path: [
      [86.61, 20.26], // Paradip
      [87.5, 21.4],
      [88.06, 22.03], // Haldia
      [87.32, 23.52], // Durgapur
    ],
  },
  {
    id: 'rail-paradip-raipur',
    label: 'Paradip–Raipur product rake',
    kind: 'rail',
    path: [
      [86.61, 20.26], // Paradip
      [84.8, 20.9],
      [82.6, 21.2],
      [81.63, 21.25], // Raipur
    ],
  },
  {
    id: 'rail-koyali-ratlam',
    label: 'Koyali–Ratlam product rake',
    kind: 'rail',
    path: [
      [73.14, 22.42], // Koyali
      [74.6, 23.1],
      [75.04, 23.33], // Ratlam
    ],
  },
];
