// src/api/resilientApiClient.ts
// Resilience layer wrapping realApiClient with per-method timeouts and circuit breakers,
// falling back to mockApiClient if the real backend is unreachable or times out.
import { mockApiClient } from '@/mocks/mockApiClient';
import { realApiClient } from './realApiClient';
import type { ApiClient } from './apiClient';

type MethodName = keyof ApiClient;

interface CircuitState {
  failures: number;
  openUntil: number | null;
}

const FAILURE_THRESHOLD = 3; // consecutive failures before opening circuit
const COOLDOWN_MS = 60_000; // time before retrying backend
const TIMEOUT_MS = 8_000; // treat hung request (>8s) as failure

const circuits: Record<string, CircuitState> = {};
const degraded = new Set<string>();
let onDegradedChange: ((m: Set<string>) => void) | null = null;

export function subscribeToDegradedState(cb: (m: Set<string>) => void) {
  onDegradedChange = cb;
  cb(new Set(degraded));
  return () => {
    onDegradedChange = null;
  };
}

function getCircuit(m: string): CircuitState {
  if (!circuits[m]) circuits[m] = { failures: 0, openUntil: null };
  return circuits[m];
}

function isOpen(m: string): boolean {
  const c = getCircuit(m);
  if (c.openUntil === null) return false;
  if (Date.now() > c.openUntil) {
    c.openUntil = null;
    c.failures = 0;
    return false;
  }
  return true;
}

function recordFailure(m: string) {
  const c = getCircuit(m);
  c.failures += 1;
  if (c.failures >= FAILURE_THRESHOLD) {
    c.openUntil = Date.now() + COOLDOWN_MS;
  }
}

function recordSuccess(m: string) {
  circuits[m] = { failures: 0, openUntil: null };
}

function setDegraded(m: string, isDegraded: boolean) {
  const was = degraded.has(m);
  if (isDegraded) degraded.add(m);
  else degraded.delete(m);
  if (was !== isDegraded) onDegradedChange?.(new Set(degraded));
}

function withTimeout<T>(pr: Promise<T>, ms: number): Promise<T> {
  return Promise.race([
    pr,
    new Promise<T>((_, rej) => setTimeout(() => rej(new Error('timeout')), ms)),
  ]);
}

function wrap<K extends MethodName>(method: K): ApiClient[K] {
  return (async (...args: any[]) => {
    const methodNameStr = String(method);
    if (!isOpen(methodNameStr)) {
      try {
        const fn = realApiClient[method] as (...a: any[]) => Promise<any>;
        const result = await withTimeout(fn(...args), TIMEOUT_MS);
        recordSuccess(methodNameStr);
        setDegraded(methodNameStr, false);
        return result;
      } catch (err) {
        console.warn(
          `[resilientApiClient] ${methodNameStr} failed -> falling back`,
          err
        );
        recordFailure(methodNameStr);
      }
    }
    setDegraded(methodNameStr, true);
    const mockFn = mockApiClient[method] as (...a: any[]) => Promise<any>;
    return mockFn(...args);
  }) as ApiClient[K];
}

export const resilientApiClient: ApiClient = {
  getRoutes: wrap('getRoutes'),
  getCorridors: wrap('getCorridors'),
  getRiskScore: wrap('getRiskScore'),
  getCorridorRisks: wrap('getCorridorRisks'),
  getVessels: wrap('getVessels'),
  getVessel: wrap('getVessel'),
  getVesselIntel: wrap('getVesselIntel'),
  getRecommendation: wrap('getRecommendation'),
  getPlants: wrap('getPlants'),
  getCrudes: wrap('getCrudes'),
  getPrices: wrap('getPrices'),
  getDelays: wrap('getDelays'),
  getHeatmap: wrap('getHeatmap'),
  getAlerts: wrap('getAlerts'),
  getSpr: wrap('getSpr'),
  getHealth: wrap('getHealth'),
  getPipelines: wrap('getPipelines'),
  setPipelineEnabled: wrap('setPipelineEnabled'),
  getIncidents: wrap('getIncidents'),
  getReports: wrap('getReports'),
  generateReport: wrap('generateReport'),
  getReport: wrap('getReport'),
  getActiveRerouteRouteId: wrap('getActiveRerouteRouteId'),
  getBlackSwanScenarios: wrap('getBlackSwanScenarios'),
  toggleBlockade: wrap('toggleBlockade'),
};
