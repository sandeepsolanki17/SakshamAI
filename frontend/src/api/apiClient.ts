// src/api/apiClient.ts
// The single seam between the app and its data source.
import type {
  AlertEvent,
  Corridor,
  CorridorRisk,
  CrudeGrade,
  DelayRecord,
  HeatCell,
  HistoricalCase,
  IncidentLog,
  PipelineStatus,
  PricePoint,
  Recommendation,
  RefineryPlant,
  ReportCertificate,
  RiskScore,
  Route,
  SprReserve,
  SystemHealth,
  Vessel,
  VesselIntel,
} from '@/types';
import { mockApiClient } from '@/mocks/mockApiClient';
import { realApiClient } from '@/api/realApiClient';
import { resilientApiClient } from '@/api/resilientApiClient';

export interface ApiClient {
  getRoutes(): Promise<Route[]>;
  getCorridors(): Promise<Corridor[]>;
  getRiskScore(routeId: string): Promise<RiskScore>;
  getCorridorRisks(): Promise<CorridorRisk[]>;
  getVessels(): Promise<Vessel[]>;
  getVessel(id: string): Promise<Vessel | undefined>;
  getVesselIntel(id: string): Promise<VesselIntel | undefined>;
  getRecommendation(routeId: string): Promise<Recommendation>;
  getPlants(): Promise<RefineryPlant[]>;
  getCrudes(): Promise<CrudeGrade[]>;
  getPrices(): Promise<PricePoint[]>;
  getDelays(): Promise<DelayRecord[]>;
  getHeatmap(range: '24h' | '7d' | '30d'): Promise<HeatCell[]>;
  getAlerts(): Promise<AlertEvent[]>;
  getSpr(): Promise<SprReserve>;
  getHealth(): Promise<SystemHealth[]>;
  getPipelines(): Promise<PipelineStatus[]>;
  setPipelineEnabled(id: PipelineStatus['id'], enabled: boolean): Promise<PipelineStatus[]>;
  getIncidents(): Promise<IncidentLog[]>;
  getReports(): Promise<ReportCertificate[]>;
  generateReport(kind: ReportCertificate['kind'], title: string): Promise<ReportCertificate>;
  getReport(id: string): Promise<ReportCertificate | undefined>;
  getActiveRerouteRouteId(): Promise<string | null>;
  getBlackSwanScenarios(): Promise<HistoricalCase[]>;
  toggleBlockade(corridorId: string, blocked: boolean): Promise<any>;
}

// Flip to true for 100% self-contained in-memory engine with zero external API key dependencies.
const USE_MOCK = false;
const USE_RESILIENT = true;

export function getApiClient(): ApiClient {
  if (USE_MOCK) return mockApiClient;
  return USE_RESILIENT ? resilientApiClient : realApiClient;
}
