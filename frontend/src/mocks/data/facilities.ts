// National infrastructure map — real Indian refineries, ports and LNG terminals
// with coordinates and current operating status. Powers the Control Room network
// map card and its heatmap drill-down. Status is seeded (deterministic) so the
// map is stable across renders but visually varied; a few nodes are pinned to
// corridors so their status tracks the live corridor risk feed.
import { seeded } from '@/lib/format';

export type FacilityType = 'refinery' | 'port' | 'lng';
export type FacilityStatus = 'normal' | 'at_risk' | 'disrupted';

export interface Facility {
  id: string;
  name: string;
  short: string;
  type: FacilityType;
  state: string;
  lat: number;
  lon: number;
  /** Corridor whose risk this node inherits, when it fronts one. */
  corridorId?: string;
  status: FacilityStatus;
  /** Throughput headline for the node tooltip (kbd for plants, MMTPA for terminals). */
  throughput: string;
}

// Raw node list (status filled in below so we can bias a realistic mix).
const RAW: Omit<Facility, 'status'>[] = [
  // Refineries
  { id: 'jamnagar', name: 'Jamnagar Refinery Complex', short: 'Jamnagar', type: 'refinery', state: 'Gujarat', lat: 22.47, lon: 69.8, corridorId: 'hormuz', throughput: '1,240 kbd' },
  { id: 'vadinar', name: 'Vadinar Refinery', short: 'Vadinar', type: 'refinery', state: 'Gujarat', lat: 22.28, lon: 69.7, corridorId: 'red_sea', throughput: '405 kbd' },
  { id: 'koyali', name: 'Koyali Refinery', short: 'Koyali', type: 'refinery', state: 'Gujarat', lat: 22.4, lon: 73.14, throughput: '275 kbd' },
  { id: 'mumbai-bpcl', name: 'Mumbai Refinery (BPCL)', short: 'Mumbai BPCL', type: 'refinery', state: 'Maharashtra', lat: 19.02, lon: 72.87, throughput: '240 kbd' },
  { id: 'mumbai-hpcl', name: 'Mumbai Refinery (HPCL)', short: 'Mumbai HPCL', type: 'refinery', state: 'Maharashtra', lat: 19.06, lon: 72.9, throughput: '150 kbd' },
  { id: 'kochi', name: 'Kochi Refinery (BPCL)', short: 'Kochi', type: 'refinery', state: 'Kerala', lat: 9.97, lon: 76.27, corridorId: 'arabian_sea', throughput: '310 kbd' },
  { id: 'manali', name: 'Manali Refinery (CPCL)', short: 'Chennai', type: 'refinery', state: 'Tamil Nadu', lat: 13.16, lon: 80.26, throughput: '210 kbd' },
  { id: 'visakh', name: 'Visakhapatnam Refinery (HPCL)', short: 'Visakhapatnam', type: 'refinery', state: 'Andhra Pradesh', lat: 17.68, lon: 83.22, throughput: '335 kbd' },
  { id: 'paradip', name: 'Paradip Refinery (IOCL)', short: 'Paradip', type: 'refinery', state: 'Odisha', lat: 20.26, lon: 86.61, corridorId: 'malacca', throughput: '300 kbd' },
  { id: 'panipat', name: 'Panipat Refinery (IOCL)', short: 'Panipat', type: 'refinery', state: 'Haryana', lat: 29.39, lon: 76.97, throughput: '300 kbd' },
  { id: 'mathura', name: 'Mathura Refinery (IOCL)', short: 'Mathura', type: 'refinery', state: 'Uttar Pradesh', lat: 27.49, lon: 77.68, throughput: '160 kbd' },
  { id: 'barauni', name: 'Barauni Refinery (IOCL)', short: 'Barauni', type: 'refinery', state: 'Bihar', lat: 25.48, lon: 85.97, throughput: '120 kbd' },
  { id: 'numaligarh', name: 'Numaligarh Refinery (NRL)', short: 'Numaligarh', type: 'refinery', state: 'Assam', lat: 26.62, lon: 93.72, throughput: '60 kbd' },

  // Ports
  { id: 'kandla', name: 'Deendayal (Kandla) Port', short: 'Kandla', type: 'port', state: 'Gujarat', lat: 23.03, lon: 70.22, corridorId: 'hormuz', throughput: '137 MMT/yr' },
  { id: 'mundra', name: 'Mundra Port', short: 'Mundra', type: 'port', state: 'Gujarat', lat: 22.84, lon: 69.72, corridorId: 'red_sea', throughput: '155 MMT/yr' },
  { id: 'jnpt', name: 'Jawaharlal Nehru Port', short: 'JNPT Mumbai', type: 'port', state: 'Maharashtra', lat: 18.95, lon: 72.95, throughput: '90 MMT/yr' },
  { id: 'visakh-port', name: 'Visakhapatnam Port', short: 'Visakh Port', type: 'port', state: 'Andhra Pradesh', lat: 17.69, lon: 83.28, throughput: '74 MMT/yr' },
  { id: 'paradip-port', name: 'Paradip Port', short: 'Paradip Port', type: 'port', state: 'Odisha', lat: 20.26, lon: 86.67, corridorId: 'malacca', throughput: '145 MMT/yr' },
  { id: 'chennai-port', name: 'Chennai Port', short: 'Chennai Port', type: 'port', state: 'Tamil Nadu', lat: 13.1, lon: 80.3, throughput: '52 MMT/yr' },
  { id: 'haldia', name: 'Haldia Port', short: 'Haldia', type: 'port', state: 'West Bengal', lat: 22.03, lon: 88.06, throughput: '46 MMT/yr' },

  // LNG terminals
  { id: 'dahej-lng', name: 'Dahej LNG Terminal', short: 'Dahej', type: 'lng', state: 'Gujarat', lat: 21.7, lon: 72.53, throughput: '17.5 MMTPA' },
  { id: 'hazira-lng', name: 'Hazira LNG Terminal', short: 'Hazira', type: 'lng', state: 'Gujarat', lat: 21.12, lon: 72.63, throughput: '5.0 MMTPA' },
  { id: 'kochi-lng', name: 'Kochi LNG Terminal', short: 'Kochi LNG', type: 'lng', state: 'Kerala', lat: 9.97, lon: 76.24, corridorId: 'arabian_sea', throughput: '5.0 MMTPA' },
  { id: 'ennore-lng', name: 'Ennore LNG Terminal', short: 'Ennore', type: 'lng', state: 'Tamil Nadu', lat: 13.24, lon: 80.32, throughput: '5.0 MMTPA' },
];

function seedStatus(i: number): FacilityStatus {
  const s = seeded(i * 4.7 + 1.3);
  if (s > 0.86) return 'disrupted';
  if (s > 0.62) return 'at_risk';
  return 'normal';
}

export const FACILITIES: Facility[] = RAW.map((f, i) => ({
  ...f,
  status: seedStatus(i),
}));

export const facilityById = (id: string): Facility | undefined =>
  FACILITIES.find((f) => f.id === id);

export const FACILITY_TYPE_LABEL: Record<FacilityType, string> = {
  refinery: 'Refinery',
  port: 'Port',
  lng: 'LNG Terminal',
};

/** Tier color key for a facility status — reuses the risk-tier palette. */
export const STATUS_TIER: Record<FacilityStatus, 'optimal' | 'disruption' | 'crisis'> = {
  normal: 'optimal',
  at_risk: 'disruption',
  disrupted: 'crisis',
};

export const STATUS_LABEL: Record<FacilityStatus, string> = {
  normal: 'Normal',
  at_risk: 'At risk',
  disrupted: 'Disrupted',
};
