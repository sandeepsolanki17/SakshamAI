import type { Corridor } from '@/types';

// Major crude transit corridors relevant to India's import mix.
export const CORRIDORS: Corridor[] = [
  {
    id: 'hormuz',
    name: 'Strait of Hormuz',
    chokepoint: 'Hormuz',
    lat: 26.57,
    lon: 56.25,
    boundary: [
      [55.9, 26.9],
      [56.7, 26.9],
      [56.9, 26.2],
      [56.1, 25.9],
      [55.7, 26.4],
    ],
  },
  {
    id: 'red_sea',
    name: 'Red Sea — Bab-el-Mandeb',
    chokepoint: 'Bab-el-Mandeb',
    lat: 12.58,
    lon: 43.33,
    boundary: [
      [42.6, 13.2],
      [43.9, 13.4],
      [44.2, 12.2],
      [43.2, 11.6],
      [42.5, 12.4],
    ],
  },
  {
    id: 'malacca',
    name: 'Strait of Malacca',
    chokepoint: 'Malacca',
    lat: 2.5,
    lon: 101.5,
    boundary: [
      [99.5, 3.8],
      [102.0, 3.2],
      [103.5, 1.4],
      [101.0, 1.0],
      [99.2, 2.6],
    ],
  },
  {
    id: 'arabian_sea',
    name: 'Arabian Sea Approach',
    chokepoint: 'Mumbai High',
    lat: 18.5,
    lon: 68.0,
    boundary: [
      [64.0, 22.0],
      [71.0, 21.0],
      [72.0, 16.0],
      [66.0, 15.0],
      [63.5, 19.0],
    ],
  },
];

export const corridorById = (id: string): Corridor | undefined =>
  CORRIDORS.find((c) => c.id === id);
