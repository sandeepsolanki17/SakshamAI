// Domain query hooks for SakshamAI.
// Configured with staleTime: 0 and refetchInterval: 1000 (1 second rapid live polling)
// across EVERY role portal and operational view.
import { useQuery } from '@tanstack/react-query';
import { getApiClient } from '@/api/apiClient';

const RAPID_LIVE_INTERVAL = 1000; // 1 second live refetch cadence across all roles

export const useRoutes = () =>
  useQuery({
    queryKey: ['routes'],
    queryFn: () => getApiClient().getRoutes(),
    staleTime: 0,
    refetchInterval: RAPID_LIVE_INTERVAL,
  });

export const useCorridors = () =>
  useQuery({
    queryKey: ['corridors'],
    queryFn: () => getApiClient().getCorridors(),
    staleTime: 0,
    refetchInterval: RAPID_LIVE_INTERVAL,
  });

export const useRiskScore = (routeId: string) =>
  useQuery({
    queryKey: ['risk', routeId],
    queryFn: () => getApiClient().getRiskScore(routeId),
    staleTime: 0,
    refetchInterval: RAPID_LIVE_INTERVAL,
  });

export const useCorridorRisks = () =>
  useQuery({
    queryKey: ['corridorRisks'],
    queryFn: () => getApiClient().getCorridorRisks(),
    staleTime: 0,
    refetchInterval: RAPID_LIVE_INTERVAL,
  });

export const useVessels = () =>
  useQuery({
    queryKey: ['vessels'],
    queryFn: () => getApiClient().getVessels(),
    staleTime: 0,
    refetchInterval: RAPID_LIVE_INTERVAL,
  });

export const useVesselIntel = (vesselId: string | null) =>
  useQuery({
    queryKey: ['vesselIntel', vesselId],
    queryFn: () => getApiClient().getVesselIntel(vesselId as string),
    enabled: !!vesselId,
    staleTime: 0,
    refetchInterval: RAPID_LIVE_INTERVAL,
  });

export const useRecommendation = (routeId: string) =>
  useQuery({
    queryKey: ['recommendation', routeId],
    queryFn: () => getApiClient().getRecommendation(routeId),
    staleTime: 0,
    refetchInterval: RAPID_LIVE_INTERVAL,
  });

export const usePlants = () =>
  useQuery({
    queryKey: ['plants'],
    queryFn: () => getApiClient().getPlants(),
    staleTime: 0,
    refetchInterval: RAPID_LIVE_INTERVAL,
  });

export const usePrices = () =>
  useQuery({
    queryKey: ['prices'],
    queryFn: () => getApiClient().getPrices(),
    staleTime: 0,
    refetchInterval: RAPID_LIVE_INTERVAL,
  });

export const useDelays = () =>
  useQuery({
    queryKey: ['delays'],
    queryFn: () => getApiClient().getDelays(),
    staleTime: 0,
    refetchInterval: RAPID_LIVE_INTERVAL,
  });

export const useHeatmap = (range: '24h' | '7d' | '30d') =>
  useQuery({
    queryKey: ['heatmap', range],
    queryFn: () => getApiClient().getHeatmap(range),
    staleTime: 0,
    refetchInterval: RAPID_LIVE_INTERVAL,
  });

export const useAlerts = () =>
  useQuery({
    queryKey: ['alerts'],
    queryFn: () => getApiClient().getAlerts(),
    staleTime: 0,
    refetchInterval: RAPID_LIVE_INTERVAL,
  });

export const useSpr = () =>
  useQuery({
    queryKey: ['spr'],
    queryFn: () => getApiClient().getSpr(),
    staleTime: 0,
    refetchInterval: RAPID_LIVE_INTERVAL,
  });

export const useHealth = () =>
  useQuery({
    queryKey: ['health'],
    queryFn: () => getApiClient().getHealth(),
    staleTime: 0,
    refetchInterval: RAPID_LIVE_INTERVAL,
  });

export const usePipelines = () =>
  useQuery({
    queryKey: ['pipelines'],
    queryFn: () => getApiClient().getPipelines(),
    staleTime: 0,
    refetchInterval: RAPID_LIVE_INTERVAL,
  });

export const useIncidents = () =>
  useQuery({
    queryKey: ['incidents'],
    queryFn: () => getApiClient().getIncidents(),
    staleTime: 0,
    refetchInterval: RAPID_LIVE_INTERVAL,
  });

export const useReports = () =>
  useQuery({
    queryKey: ['reports'],
    queryFn: () => getApiClient().getReports(),
    staleTime: 0,
    refetchInterval: RAPID_LIVE_INTERVAL,
  });

export const useActiveReroute = () =>
  useQuery({
    queryKey: ['activeReroute'],
    queryFn: () => getApiClient().getActiveRerouteRouteId(),
    staleTime: 0,
    refetchInterval: RAPID_LIVE_INTERVAL,
  });
