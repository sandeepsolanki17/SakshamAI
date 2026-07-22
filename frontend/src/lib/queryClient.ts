import { QueryClient } from '@tanstack/react-query';

/**
 * staleTime is 300s to mirror the backend's 300s cache TTL — the simulator
 * pushes fresh data by invalidating query keys, not by refetch polling.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 300_000,
      gcTime: 600_000,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});
