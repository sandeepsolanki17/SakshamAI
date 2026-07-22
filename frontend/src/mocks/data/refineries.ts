import type { CrudeGrade, RefineryPlant } from '@/types';

export const PLANTS: RefineryPlant[] = [
  {
    id: 'jamnagar',
    name: 'Jamnagar Complex',
    location: 'Gujarat',
    capacityKbd: 1240,
    maxSulfurPct: 2.8,
    minApiGravity: 22,
    maxApiGravity: 42,
    bufferDays: 11,
  },
  {
    id: 'vadinar',
    name: 'Vadinar Refinery',
    location: 'Gujarat',
    capacityKbd: 405,
    maxSulfurPct: 2.5,
    minApiGravity: 24,
    maxApiGravity: 40,
    bufferDays: 7,
  },
  {
    id: 'mundra',
    name: 'Mundra Terminal',
    location: 'Gujarat',
    capacityKbd: 300,
    maxSulfurPct: 2.0,
    minApiGravity: 28,
    maxApiGravity: 45,
    bufferDays: 6,
  },
  {
    id: 'cochin',
    name: 'Kochi Refinery',
    location: 'Kerala',
    capacityKbd: 310,
    maxSulfurPct: 3.2,
    minApiGravity: 20,
    maxApiGravity: 38,
    bufferDays: 9,
  },
  {
    id: 'paradip',
    name: 'Paradip Refinery',
    location: 'Odisha',
    capacityKbd: 300,
    maxSulfurPct: 3.5,
    minApiGravity: 18,
    maxApiGravity: 36,
    bufferDays: 8,
  },
];

export const CRUDES: CrudeGrade[] = [
  { id: 'basrah-medium', name: 'Basrah Medium', source: 'Iraq', sulfurPct: 2.9, apiGravity: 30, pricePerBbl: 78.4 },
  { id: 'arab-light', name: 'Arab Light', source: 'Saudi Arabia', sulfurPct: 1.8, apiGravity: 33, pricePerBbl: 81.2 },
  { id: 'arab-heavy', name: 'Arab Heavy', source: 'Saudi Arabia', sulfurPct: 2.9, apiGravity: 27, pricePerBbl: 76.9 },
  { id: 'murban', name: 'Murban', source: 'UAE', sulfurPct: 0.8, apiGravity: 40, pricePerBbl: 84.1 },
  { id: 'bonny-light', name: 'Bonny Light', source: 'Nigeria', sulfurPct: 0.15, apiGravity: 35, pricePerBbl: 86.7 },
  { id: 'urals', name: 'Urals', source: 'Russia', sulfurPct: 1.7, apiGravity: 31, pricePerBbl: 68.3 },
  { id: 'wti-midland', name: 'WTI Midland', source: 'USA', sulfurPct: 0.4, apiGravity: 42, pricePerBbl: 82.5 },
  { id: 'es-sider', name: 'Es Sider', source: 'Libya', sulfurPct: 0.45, apiGravity: 37, pricePerBbl: 83.0 },
  { id: 'kirkuk', name: 'Kirkuk', source: 'Iraq', sulfurPct: 2.0, apiGravity: 35, pricePerBbl: 77.1 },
  { id: 'oman-blend', name: 'Oman Blend', source: 'Oman', sulfurPct: 1.4, apiGravity: 34, pricePerBbl: 82.0 },
];

export const plantById = (id: string): RefineryPlant | undefined =>
  PLANTS.find((p) => p.id === id);
