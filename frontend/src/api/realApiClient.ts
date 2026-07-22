// HTTP implementation of ApiClient calling the SakshamAI FastAPI backend.
import type { ApiClient } from '@/api/apiClient';

const BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

async function fetchJson<T>(endpoint: string, options?: RequestInit): Promise<T> {
  const token = localStorage.getItem('saksham_token');
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options?.headers as Record<string, string>),
  };
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const res = await fetch(`${BASE_URL}${endpoint}`, { ...options, headers });
  if (!res.ok) {
    throw new Error(`API error ${res.status} on ${endpoint}: ${res.statusText}`);
  }
  return res.json();
}

export const realApiClient: ApiClient = {
  getRoutes: () => fetchJson('/routes'),
  getCorridors: () => fetchJson('/corridors'),
  getRiskScore: (routeId) => fetchJson(`/risk-scores/${routeId}`),
  getCorridorRisks: () => fetchJson('/corridor-risks'),
  getVessels: () => fetchJson('/vessels'),
  getVessel: (id) => fetchJson(`/vessels/${id}`),
  getVesselIntel: (id) => fetchJson(`/vessels/${id}/intel`),
  getRecommendation: (routeId) => fetchJson(`/recommendations/${routeId}`),
  getPlants: () => fetchJson('/plants'),
  getCrudes: () => fetchJson('/crudes'),
  getPrices: () => fetchJson('/prices'),
  getDelays: () => fetchJson('/delays'),
  getHeatmap: (range) => fetchJson(`/heatmap?range=${range}`),
  getAlerts: () => fetchJson('/alerts'),
  getSpr: () => fetchJson('/spr'),
  getHealth: async () => {
    const data = await fetchJson<{ health: any[] }>('/health');
    return data.health || data;
  },
  getPipelines: () => fetchJson('/pipelines'),
  setPipelineEnabled: (id, enabled) =>
    fetchJson(`/pipelines/${id}/toggle`, {
      method: 'POST',
      body: JSON.stringify({ enabled }),
    }),
  getIncidents: () => fetchJson('/incidents'),
  getReports: () => fetchJson('/reports'),
  generateReport: (kind, title) =>
    fetchJson('/reports/generate', {
      method: 'POST',
      body: JSON.stringify({ kind, title }),
    }),
  getReport: (id) => fetchJson(`/reports/${id}`),
  getActiveRerouteRouteId: async () => {
    const data = await fetchJson<{ routeId: string | null }>('/reroute/active');
    return data.routeId;
  },
  getBlackSwanScenarios: () => fetchJson('/black-swan'),
  toggleBlockade: (corridorId, blocked) =>
    fetchJson(`/corridor-risks/${corridorId}/toggle`, {
      method: 'POST',
      body: JSON.stringify({ blocked }),
    }),
};
