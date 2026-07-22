// The "make it feel alive" layer. Mutates the in-memory store on staggered
// intervals (4–6s) and emits bus events so the UI updates continuously during
// a live demo. Started once from a React provider; safe to start/stop idempotently.
import { ROUTES } from './data/routes';
import { CORRIDORS } from './data/corridors';
import { buildRiskScore, state } from './store';
import { emit } from './bus';
import { clamp } from '@/lib/format';
import { tierForScore, tierMeta } from '@/lib/riskTiers';
import { interpolateRoutePath } from '@/lib/geo';
import type { AlertEvent, RiskTier } from '@/types';

let timers: ReturnType<typeof setInterval>[] = [];
let running = false;
let seq = 0;
const lastRouteAlertTime: Record<string, number> = {};

const nextId = (p: string) => `${p}-${Date.now().toString(36)}-${seq++}`;

function moveVessels() {
  state.vessels.forEach((v, idx) => {
    const route = (v.routeId ? ROUTES.find((r) => r.id === v.routeId) : null) ?? ROUTES[idx % ROUTES.length];

    const stepProgress = (v.speed / 100) * 0.0035;
    let newProgress = (v.progress ?? 0.5) + stepProgress;
    if (newProgress > 0.98) {
      newProgress = 0.02;
    }
    v.progress = newProgress;

    const laneOffset = v.laneOffset ?? (idx % 2 === 0 ? 0.05 : -0.05);
    const { lat, lon, heading } = interpolateRoutePath(route.path, newProgress, laneOffset);

    v.lat = lat;
    v.lon = lon;
    v.heading = heading;

    const jitter = (Math.random() - 0.5) * 0.8;
    v.speed = clamp(Math.round((v.speed + jitter) * 10) / 10, 0, 22);

    if (v.deviation) {
      v.deviation.currentSpeed = v.speed;
      v.deviation.magnitude = clamp(v.deviation.magnitude + (Math.random() - 0.5) * 0.05, 0.2, 1);
    }

    v.history = [
      ...v.history.slice(-23),
      { t: new Date().toISOString(), speed: v.speed, heading: v.heading },
    ];
  });

  emit('tick', { keys: ['vessels'] });
}

function driftRisk() {
  const route = ROUTES[Math.floor(Math.random() * ROUTES.length)];
  const prev = state.riskScores[route.id];
  const prevTier = prev.riskTier;
  const delta = (Math.random() - 0.55) * 7;
  const nextScore = clamp(prev.hazardScore + delta, 4, 99);
  state.riskScores[route.id] = buildRiskScore(route.id, nextScore, false);
  const nextTier = tierForScore(nextScore);

  emit('tick', { keys: ['risk', route.id, 'corridorRisks', 'heatmap', 'recommendation'] });

  const nowMs = Date.now();
  const lastAlert = lastRouteAlertTime[route.id] || 0;

  // Only emit new tier alerts if 45s has passed since last alert on this route
  if (nextTier !== prevTier && nowMs - lastAlert > 45_000) {
    lastRouteAlertTime[route.id] = nowMs;
    emit('alert', tierChangeAlert(route.id, route.corridorId, prevTier, nextTier));
  }
}

function tierChangeAlert(
  routeId: string,
  corridorId: string,
  from: RiskTier,
  to: RiskTier,
): AlertEvent {
  const worsened = tierMeta(to).min < tierMeta(from).min;
  const corridor = CORRIDORS.find((c) => c.id === corridorId);
  const severity = to === 'critical_crisis' ? 'critical' : to === 'optimal' ? 'info' : 'warning';
  return {
    id: nextId('al'),
    severity,
    title: `${corridor?.name ?? 'Corridor'} ${worsened ? 'escalated' : 'eased'} to ${tierMeta(to).label}`,
    body: worsened
      ? `Fused hazard crossed from ${tierMeta(from).label} into ${tierMeta(to).label} on ${routeId.replace('route-', '').replace(/-/g, ' ')}.`
      : `Conditions improved to ${tierMeta(to).label}; sourcing pressure relieved.`,
    corridorId,
    routeId,
    fromTier: from,
    toTier: to,
    createdAt: new Date().toISOString(),
    read: false,
    facility: corridor?.name ?? 'Corridor',
    assignedTeam: worsened ? 'Corridor Watch · Ops' : 'Corridor Watch',
    recommendedAction: worsened
      ? severity === 'critical'
        ? 'Convene sourcing review; stage compatible alternates and pre-clear reroute.'
        : 'Increase monitoring cadence; verify vessel deviations against the corridor baseline.'
      : 'No action required — stand down elevated monitoring.',
  };
}

function updateAmbient() {
  state.spr.daysCover = clamp(
    Math.round((state.spr.daysCover - state.spr.drawdownPerDay + (Math.random() - 0.48) * 0.05) * 100) / 100,
    7,
    12,
  );
  state.health = [
    ...state.health.slice(-39),
    {
      t: new Date().toISOString(),
      queryLatencyMs: Math.round(120 + Math.random() * 220),
      ingestRate: Math.round(40 + Math.random() * 30),
      errorRate: Math.round(Math.random() * 4 * 100) / 100,
    },
  ];
  state.pipelines.forEach((p) => {
    if (p.enabled) p.lastPollAt = new Date().toISOString();
  });
  emit('tick', { keys: ['spr', 'health', 'pipelines'] });
}

export function recordAlert(alert: AlertEvent) {
  state.alerts = [alert, ...state.alerts].slice(0, 60);
}

export function startSimulator() {
  if (running) return;
  running = true;
  timers = [
    setInterval(moveVessels, 4000),
    setInterval(driftRisk, 6000),
    setInterval(updateAmbient, 5000),
  ];
  setTimeout(() => emit('tick', { keys: ['corridorRisks'] }), 500);
}

export function stopSimulator() {
  timers.forEach(clearInterval);
  timers = [];
  running = false;
}
