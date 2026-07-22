import { getApiClient } from '@/api/apiClient';
import { useAlertStore } from '@/store/alertStore';
import { ROUTES } from '@/mocks/data/routes';
import { tierForScore } from '@/lib/riskTiers';
import type { AssistantContext } from './types';

/**
 * Assemble a live snapshot from the SAME store the rest of the app reads.
 * This is the data the assistant reasons over. To move to a real backend-proxied
 * LLM later, keep this assembler and swap `answerQuery` for the network call.
 */
export async function assembleContext(): Promise<AssistantContext> {
  const api = getApiClient();
  const [corridorRisks, vessels, spr] = await Promise.all([
    api.getCorridorRisks(),
    api.getVessels(),
    api.getSpr(),
  ]);

  const avgHazard = corridorRisks.length
    ? Math.round(corridorRisks.reduce((a, b) => a + b.hazardScore, 0) / corridorRisks.length)
    : 0;
  const worstC = [...corridorRisks].sort((a, b) => a.hazardScore - b.hazardScore)[0];

  const deviations = vessels.filter((v) => v.deviation);
  const top = [...deviations]
    .sort((a, b) => (b.deviation!.magnitude - a.deviation!.magnitude))
    .slice(0, 5)
    .map((v) => ({
      name: v.name,
      vesselClass: v.vesselClass,
      corridor: corridorRisks.find((c) => c.corridorId === v.corridorId)?.name ?? v.corridorId,
      type: v.deviation!.type.replace('_', ' '),
      magnitude: Math.round(v.deviation!.magnitude * 100),
    }));

  const alerts = useAlertStore.getState().alerts;

  // Recommendation for a route in the worst corridor.
  const worstRoute = worstC ? ROUTES.find((r) => r.corridorId === worstC.corridorId) : undefined;
  let recommendation: AssistantContext['recommendation'] = null;
  if (worstRoute) {
    const rec = await api.getRecommendation(worstRoute.id);
    const best = rec.options[0];
    recommendation = {
      corridor: worstC.name,
      plantName: rec.plantName,
      headline: rec.headline,
      topOption: best
        ? { crudeName: best.crudeName, source: best.source, matchScore: best.matchScore, etaDays: best.etaDays }
        : undefined,
    };
  }

  const plants = await api.getPlants();

  return {
    updatedAt: new Date().toISOString(),
    national: {
      avgHazard,
      worst: worstC
        ? { name: worstC.name, score: worstC.hazardScore, tier: worstC.riskTier }
        : { name: '—', score: 100, tier: tierForScore(100) },
    },
    corridors: corridorRisks.map((c) => ({
      id: c.corridorId,
      name: c.name,
      hazardScore: c.hazardScore,
      riskTier: c.riskTier,
      vesselsAffected: c.vesselsAffected,
    })),
    alerts: {
      total: alerts.length,
      critical: alerts.filter((a) => a.severity === 'critical').length,
      warning: alerts.filter((a) => a.severity === 'warning').length,
      degraded: alerts.slice(0, 6).some((a) => a.degraded),
      recent: alerts.slice(0, 4).map((a) => ({ title: a.title, severity: a.severity, degraded: a.degraded })),
    },
    vessels: { tracked: vessels.length, deviating: deviations.length, top },
    spr: { daysCover: spr.daysCover, targetDays: spr.targetDays },
    recommendation,
    plants: plants.map((p) => ({ name: p.name, bufferDays: p.bufferDays })),
  };
}
