// Central in-memory state. The simulator mutates this; the API client
// reads snapshots from it. Nothing here touches localStorage.
import type {
  AlertEvent,
  CorridorRisk,
  DelayRecord,
  IncidentLog,
  PipelineStatus,
  PricePoint,
  ReportCertificate,
  RiskScore,
  SprReserve,
  SystemHealth,
  Vessel,
} from '@/types';
import { CORRIDORS } from './data/corridors';
import { ROUTES } from './data/routes';
import { seeded, clamp } from '@/lib/format';
import { tierForScore } from '@/lib/riskTiers';
import { interpolateRoutePath } from '@/lib/geo';

const VESSEL_NAMES = [
  'Al Marzoqah', 'Front Altair', 'Kokuka Courageous', 'Sea Titan', 'Nissos Rhenia',
  'Devon', 'Maran Apollo', 'Olympic Legend', 'Pacific Jewel', 'Northern Star',
  'Cygnus Voyager', 'Aegean Dignity', 'Silver Muna', 'Desh Vaibhav', 'Swarna Kaveri',
  'Blue Marlin', 'Cape Enigma', 'Orion Trader', 'Meridian Grace', 'Halcyon Dawn',
  'Vela Crest', 'Indus Pioneer', 'Ganga Spirit', 'Coral Horizon', 'Suez Runner',
  'Arabian Pearl', 'Bengal Empress', 'Konkan Envoy', 'Deccan Voyager', 'Malabar Wind',
];
const CLASSES: Vessel['vesselClass'][] = ['VLCC', 'Suezmax', 'Aframax', 'Panamax', 'LNG'];
const FLAGS = ['LR', 'PA', 'MH', 'SG', 'IN', 'GR', 'MT'];
const CARGOES = ['Basrah Medium', 'Arab Light', 'Arab Heavy', 'Murban', 'Urals', 'Oman Blend', 'LNG'];

const now = () => new Date().toISOString();
const isoMinutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();
const isoDaysAgo = (d: number) => new Date(Date.now() - d * 86_400_000).toISOString();

function makeVessels(): Vessel[] {
  const vessels: Vessel[] = [];
  for (let i = 0; i < 26; i++) {
    const route = ROUTES[i % ROUTES.length];
    const corridor = CORRIDORS.find((c) => c.id === route.corridorId) ?? CORRIDORS[0];

    const progress = clamp(0.08 + (seeded(i * 3.7) * 0.84), 0.05, 0.95);
    const laneOffset = (seeded(i * 5.1) - 0.5) * 0.12;

    const { lat, lon, heading } = interpolateRoutePath(route.path, progress, laneOffset);

    const baseline = 11 + Math.round(seeded(i * 2.3) * 6);
    const deviating = seeded(i * 5.5) > 0.72;
    const speed = deviating
      ? clamp(baseline - 4 - seeded(i) * 5, 0, baseline)
      : clamp(baseline + (seeded(i * 1.7) - 0.5) * 2, 5, 20);

    const id = `v-${i + 1}`;
    const history = Array.from({ length: 24 }, (_, h) => ({
      t: isoMinutesAgo((24 - h) * 15),
      speed: clamp(baseline + (seeded(i + h) - 0.5) * 4 - (deviating && h > 16 ? h - 16 : 0), 0, 22),
      heading,
    }));

    vessels.push({
      id,
      name: VESSEL_NAMES[i % VESSEL_NAMES.length],
      imo: `9${(700000 + i * 137).toString().slice(0, 6)}`,
      vesselClass: CLASSES[i % CLASSES.length],
      flag: FLAGS[i % FLAGS.length],
      lat,
      lon,
      heading,
      speed: Math.round(speed * 10) / 10,
      baselineSpeed: baseline,
      corridorId: corridor.id,
      routeId: route.id,
      progress,
      laneOffset,
      cargo: CARGOES[i % CARGOES.length],
      deviation: deviating
        ? {
            vesselId: id,
            type: (['speed_drop', 'course_change', 'loiter', 'ais_gap'] as const)[i % 4],
            corridorId: corridor.id,
            baselineSpeed: baseline,
            currentSpeed: Math.round(speed * 10) / 10,
            magnitude: clamp(0.4 + seeded(i * 4.4) * 0.6, 0, 1),
            detectedAt: isoMinutesAgo(Math.round(seeded(i) * 90)),
          }
        : null,
      history,
    });
  }
  return vessels;
}

function makeRiskScores(): Record<string, RiskScore> {
  const map: Record<string, RiskScore> = {};
  ROUTES.forEach((r, i) => {
    const score = clamp(Math.round(40 + seeded(i * 6.3) * 55), 0, 100);
    map[r.id] = buildRiskScore(r.id, score, false);
  });
  return map;
}

/**
 * Divergence threshold (stddev on a 0-100 scale). When the four agent
 * signals disagree beyond this, the fused score confidence is clamped
 * low and a human-review note is injected into the top driver.
 */
const CONSENSUS_STDDEV_THRESHOLD = 25;
const COLLAPSED_CONFIDENCE_CAP = 0.38;

export function buildRiskScore(routeId: string, score: number, degraded: boolean): RiskScore {
  const s = clamp(Math.round(score), 0, 100);

  // --- 1. Independent agent signals (each ± jitter around the fused score) ---
  // Use a route-seeded hash so a given route produces repeatable-ish jitter
  // within a tick but the four agents can genuinely diverge.
  const hash = routeId.split('').reduce((h, c) => (h * 31 + c.charCodeAt(0)) | 0, 0);
  const jitter = (idx: number): number => {
    const x = Math.sin(hash * 9301 + idx * 49297 + Date.now() * 0.0001) * 0.5 + 0.5;
    return (x - 0.5) * 60; // ±30 swing per agent
  };

  const rawSignals = [
    clamp(s + jitter(0), 0, 100), // news
    clamp(s + jitter(1), 0, 100), // ais
    clamp(s + jitter(2), 0, 100), // price
    clamp(s + jitter(3), 0, 100), // refinery
  ];

  // --- 2. Compute variance / stddev across the four agent contributions ---
  const mean = rawSignals.reduce((a, b) => a + b, 0) / rawSignals.length;
  const variance =
    rawSignals.reduce((sum, v) => sum + (v - mean) ** 2, 0) / rawSignals.length;
  const stddev = Math.sqrt(variance);

  const consensusCollapsed = stddev > CONSENSUS_STDDEV_THRESHOLD;

  // --- 3. Confidence ---
  // Normal: 0.70–0.97 range. Collapsed: clamped ≤ 0.38.
  const baseConfidence = degraded
    ? 0.52
    : clamp(0.7 + (s / 100) * 0.25, 0.5, 0.97);
  const confidence = consensusCollapsed
    ? clamp(baseConfidence * 0.35, 0.12, COLLAPSED_CONFIDENCE_CAP)
    : baseConfidence;

  // --- 4. Contribution weights (normalised to 0-100 relative) ---
  const total = rawSignals.reduce((a, b) => a + b, 0) || 1;
  const contributions = rawSignals.map((v) => Math.round((v / total) * 100));

  // --- 5. Build drivers with optional consensus-collapse note ---
  const agentMeta: Array<{ agent: 'news' | 'ais' | 'price' | 'refinery'; label: string; defaultNote: string }> = [
    { agent: 'news', label: 'Geopolitical signal', defaultNote: 'News Intelligence Agent' },
    { agent: 'ais', label: 'Vessel deviations', defaultNote: 'AIS Ship Tracking Agent' },
    { agent: 'price', label: 'Spot price shock', defaultNote: 'Oil Price Agent' },
    { agent: 'refinery', label: 'Feedstock fit', defaultNote: 'Refinery Intelligence Agent' },
  ];

  // Find top contributing agent index
  const topIdx = contributions.indexOf(Math.max(...contributions));

  const drivers = agentMeta.map((m, i) => ({
    agent: m.agent,
    label: m.label,
    contribution: contributions[i],
    note:
      consensusCollapsed && i === topIdx
        ? 'Agent consensus collapsed — signals conflict, human review required.'
        : m.defaultNote,
  }));

  return {
    routeId,
    hazardScore: s,
    riskTier: tierForScore(s),
    confidence,
    updatedAt: now(),
    degraded: degraded || false,
    drivers,
  };
}

function makePrices(): PricePoint[] {
  const out: PricePoint[] = [];
  let brent = 82.4;
  for (let i = 0; i < 90; i++) {
    const step = (seeded(i * 1.31) - 0.5) * 1.6 + Math.sin(i / 22) * 0.22;
    brent = clamp(brent + step, 72, 94);
    const wtiSpread = 3.5 + (seeded(i * 2.17) - 0.5) * 1.2;
    const dubaiSpread = 1.8 + (seeded(i * 3.03) - 0.5) * 0.9;
    out.push({
      t: isoDaysAgo(90 - i),
      brent: Math.round(brent * 100) / 100,
      wti: Math.round((brent - wtiSpread) * 100) / 100,
      dubai: Math.round((brent - dubaiSpread) * 100) / 100,
    });
  }
  return out;
}

function makeDelays(): DelayRecord[] {
  const classes: Vessel['vesselClass'][] = ['VLCC', 'Suezmax', 'Aframax', 'Panamax', 'LNG'];
  const out: DelayRecord[] = [];
  for (let d = 60; d >= 0; d--) {
    CORRIDORS.forEach((c, ci) => {
      const cls = classes[(d + ci) % classes.length];
      out.push({
        date: isoDaysAgo(d).slice(0, 10),
        corridorId: c.id,
        vesselClass: cls,
        avgDelayHours: Math.round((4 + seeded(d + ci * 2) * 40) * 10) / 10,
        transits: 3 + Math.round(seeded(d * ci + 1) * 12),
      });
    });
  }
  return out;
}

function makeHealth(): SystemHealth[] {
  return Array.from({ length: 40 }, (_, i) => ({
    t: isoMinutesAgo((40 - i) * 3),
    queryLatencyMs: Math.round(120 + seeded(i) * 180 + (i > 30 ? 60 : 0)),
    ingestRate: Math.round(40 + seeded(i * 2) * 30),
    errorRate: Math.round(seeded(i * 3) * 4 * 100) / 100,
  }));
}

function makePipelines(): PipelineStatus[] {
  return [
    { id: 'news', label: 'News Intelligence', enabled: true, lastPollAt: isoMinutesAgo(1), throughput: 42, degraded: false },
    { id: 'ais', label: 'AIS Ship Tracking', enabled: true, lastPollAt: isoMinutesAgo(1), throughput: 128, degraded: false },
    { id: 'price', label: 'Oil Price Feed', enabled: true, lastPollAt: isoMinutesAgo(2), throughput: 16, degraded: false },
    { id: 'refinery', label: 'Refinery Intelligence', enabled: true, lastPollAt: isoMinutesAgo(4), throughput: 9, degraded: false },
  ];
}

function makeIncidents(): IncidentLog[] {
  return [
    { id: 'inc-1', level: 'info', source: 'coordinator', message: 'Fusion cycle completed in 4.2s', at: isoMinutesAgo(2) },
    { id: 'inc-2', level: 'info', source: 'ais', message: 'Vessel positions updated along maritime sea lanes', at: isoMinutesAgo(9) },
    { id: 'inc-3', level: 'info', source: 'price', message: 'Brent spot updated (+1.4%)', at: isoMinutesAgo(15) },
    { id: 'inc-4', level: 'info', source: 'news', message: 'Geopolitical sentiment signal refreshed', at: isoMinutesAgo(28) },
    { id: 'inc-5', level: 'info', source: 'report', message: 'Situation report SR-2291 generated', at: isoMinutesAgo(46) },
  ];
}

function makeReports(): ReportCertificate[] {
  return [
    { id: 'SR-2291', title: 'Hormuz Situation Report', kind: 'situation', status: 'available', createdAt: isoMinutesAgo(46), sizeKb: 812 },
    { id: 'CERT-1180', title: 'Reserve Cover Certificate', kind: 'certificate', status: 'available', createdAt: isoDaysAgo(1), sizeKb: 344 },
    { id: 'AUD-0442', title: 'Sourcing Decision Audit Trail', kind: 'audit', status: 'available', createdAt: isoDaysAgo(3), sizeKb: 1290 },
  ];
}

function makeAlerts(): AlertEvent[] {
  return [
    {
      id: 'al-seed-1', severity: 'critical', title: 'Hormuz risk escalated to Critical',
      body: 'Fused hazard score crossed into critical band following vessel loiter cluster.',
      corridorId: 'hormuz', routeId: 'route-basra-jamnagar',
      fromTier: 'significant_disruption', toTier: 'critical_crisis',
      createdAt: isoMinutesAgo(6), read: false,
    },
    {
      id: 'al-seed-2', severity: 'warning', title: 'Red Sea friction rising',
      body: 'News Intelligence Agent flagged elevated geopolitical tokens on Bab-el-Mandeb.',
      corridorId: 'red_sea', routeId: 'route-sidi-kerir-vadinar',
      fromTier: 'optimal', toTier: 'early_friction',
      createdAt: isoMinutesAgo(22), read: false,
    },
  ];
}

export interface MockState {
  vessels: Vessel[];
  riskScores: Record<string, RiskScore>;
  prices: PricePoint[];
  delays: DelayRecord[];
  health: SystemHealth[];
  pipelines: PipelineStatus[];
  incidents: IncidentLog[];
  reports: ReportCertificate[];
  alerts: AlertEvent[];
  spr: SprReserve;
  activeRerouteRouteId: string | null;
}

export const state: MockState = {
  vessels: makeVessels(),
  riskScores: makeRiskScores(),
  prices: makePrices(),
  delays: makeDelays(),
  health: makeHealth(),
  pipelines: makePipelines(),
  incidents: makeIncidents(),
  reports: makeReports(),
  alerts: makeAlerts(),
  spr: { daysCover: 9.5, targetDays: 12, volumeMmbbl: 39.2, drawdownPerDay: 0.02 },
  activeRerouteRouteId: 'route-basra-jamnagar',
};

export function corridorRisks(): CorridorRisk[] {
  return CORRIDORS.map((c) => {
    const routeScores = ROUTES.filter((r) => r.corridorId === c.id).map(
      (r) => state.riskScores[r.id]?.hazardScore ?? 75,
    );
    const avg = routeScores.length
      ? Math.round(routeScores.reduce((a, b) => a + b, 0) / routeScores.length)
      : 75;
    return {
      corridorId: c.id,
      name: c.name,
      hazardScore: avg,
      riskTier: tierForScore(avg),
      vesselsAffected: state.vessels.filter(
        (v) => v.corridorId === c.id && v.deviation,
      ).length,
    };
  });
}
