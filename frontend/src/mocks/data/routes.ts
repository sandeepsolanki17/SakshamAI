import type { Route } from '@/types';

// Crude shipping routes into Indian refineries. Paths are coarse [lon,lat] waypoints.
export const ROUTES: Route[] = [
  {
    id: 'route-basra-jamnagar',
    label: 'Basra → Jamnagar',
    origin: 'Basra, Iraq',
    destination: 'Jamnagar, India',
    corridorId: 'hormuz',
    kind: 'sea',
    path: [
      [47.8, 30.0],
      [50.5, 28.5],
      [54.0, 26.8],
      [56.25, 26.57],
      [60.0, 24.5],
      [66.0, 22.5],
      [69.9, 22.35],
    ],
  },
  {
    id: 'route-ras-tanura-mundra',
    label: 'Ras Tanura → Mundra',
    origin: 'Ras Tanura, Saudi Arabia',
    destination: 'Mundra, India',
    corridorId: 'hormuz',
    kind: 'sea',
    path: [
      [50.16, 26.7],
      [52.5, 26.9],
      [56.25, 26.57],
      [61.0, 24.0],
      [66.5, 22.9],
      [69.7, 22.83],
    ],
  },
  {
    id: 'route-sidi-kerir-vadinar',
    label: 'Sidi Kerir → Vadinar',
    origin: 'Sidi Kerir, Egypt',
    destination: 'Vadinar, India',
    corridorId: 'red_sea',
    kind: 'sea',
    path: [
      [29.6, 31.1],
      [34.0, 27.5],
      [38.0, 20.0],
      [43.33, 12.58],
      [51.0, 12.5],
      [60.0, 18.0],
      [69.7, 22.4],
    ],
  },
  {
    id: 'route-bonny-cochin',
    label: 'Bonny → Cochin',
    origin: 'Bonny, Nigeria',
    destination: 'Cochin, India',
    corridorId: 'arabian_sea',
    kind: 'sea',
    path: [
      [7.2, 4.4],
      [20.0, -10.0],
      [45.0, -5.0],
      [60.0, 8.0],
      [72.0, 12.0],
      [76.26, 9.97],
    ],
  },
  {
    id: 'route-dumai-paradip',
    label: 'Dumai → Paradip',
    origin: 'Dumai, Indonesia',
    destination: 'Paradip, India',
    corridorId: 'malacca',
    kind: 'sea',
    path: [
      [101.45, 1.68],
      [101.5, 2.5],
      [98.0, 6.0],
      [92.0, 12.0],
      [86.6, 20.26],
    ],
  },
];

export const routeById = (id: string): Route | undefined =>
  ROUTES.find((r) => r.id === id);
