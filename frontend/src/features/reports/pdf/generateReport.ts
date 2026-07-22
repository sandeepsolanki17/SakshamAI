import { pdf } from '@react-pdf/renderer';
import { createElement } from 'react';
import { getApiClient } from '@/api/apiClient';
import { ReportDocument, registerFonts } from './ReportDocument';
import { tierMeta } from '@/lib/riskTiers';
import { fmtDateTime } from '@/lib/format';
import type { ReportCertificate, RiskTier } from '@/types';

export interface ReportPayload {
  id: string;
  title: string;
  kindLabel: string;
  corridorName: string;
  generatedAt: string;
  hazardScore: number;
  riskTier: RiskTier;
  riskTierLabel: string;
  confidence: number;
  degraded: boolean;
  deviations: Array<{ name: string; vesselClass: string; type: string; magnitude: number }>;
  recommendation: {
    plantName: string;
    headline: string;
    rationale: string;
    options: Array<{ crudeName: string; source: string; verdict: string; matchScore: number; etaDays: number; pricePerBbl: number }>;
  };
}

const KIND_LABEL: Record<ReportCertificate['kind'], string> = {
  situation: 'Situation Report',
  certificate: 'Certificate',
  audit: 'Audit Trail',
};

const DEV_LABEL: Record<string, string> = {
  speed_drop: 'Speed drop',
  course_change: 'Course change',
  loiter: 'Loitering',
  reroute: 'Reroute',
  ais_gap: 'AIS gap',
};

/** Assemble the report payload from live state for a given route. */
export async function buildReportPayload(
  routeId: string,
  kind: ReportCertificate['kind'],
  title: string,
  id: string,
): Promise<ReportPayload> {
  const api = getApiClient();
  const [routes, risk, rec, vessels, corridors] = await Promise.all([
    api.getRoutes(),
    api.getRiskScore(routeId),
    api.getRecommendation(routeId),
    api.getVessels(),
    api.getCorridors(),
  ]);
  const route = routes.find((r) => r.id === routeId);
  const corridor = corridors.find((c) => c.id === route?.corridorId);
  const deviations = vessels
    .filter((v) => v.corridorId === route?.corridorId && v.deviation)
    .map((v) => ({
      name: v.name,
      vesselClass: v.vesselClass,
      type: DEV_LABEL[v.deviation!.type] ?? v.deviation!.type,
      magnitude: Math.round(v.deviation!.magnitude * 100),
    }));

  return {
    id,
    title,
    kindLabel: KIND_LABEL[kind],
    corridorName: corridor?.name ?? '—',
    generatedAt: fmtDateTime(new Date().toISOString()),
    hazardScore: risk.hazardScore,
    riskTier: risk.riskTier,
    riskTierLabel: tierMeta(risk.riskTier).label,
    confidence: risk.confidence,
    degraded: risk.degraded,
    deviations,
    recommendation: {
      plantName: rec.plantName,
      headline: rec.headline,
      rationale: rec.rationale,
      options: rec.options.map((o) => ({
        crudeName: o.crudeName,
        source: o.source,
        verdict: o.verdict,
        matchScore: o.matchScore,
        etaDays: o.etaDays,
        pricePerBbl: o.pricePerBbl,
      })),
    },
  };
}

/** Render the payload to a real PDF Blob, falling back to Latin-only on font error. */
export async function renderReportPdf(payload: ReportPayload): Promise<Blob> {
  // react-pdf's pdf() expects a Document element; our wrapper returns one. The
  // cast bridges the component-prop typing to its DocumentProps expectation.
  const doc = (useDeva: boolean) =>
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    createElement(ReportDocument, { payload, useDeva }) as any;
  try {
    registerFonts();
    return await pdf(doc(true)).toBlob();
  } catch {
    // Font embedding failed — render a guaranteed Latin-only document instead.
    return await pdf(doc(false)).toBlob();
  }
}

/** Trigger a browser download of a generated PDF blob. */
export function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
