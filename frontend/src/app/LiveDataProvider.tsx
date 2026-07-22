import { useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { on } from '@/mocks/bus';
import { recordAlert, startSimulator, stopSimulator } from '@/mocks/simulator';
import { getApiClient } from '@/api/apiClient';
import { subscribeToDegradedState } from '@/api/resilientApiClient';
import { useAlertStore } from '@/store/alertStore';

/**
 * Boots the live data provider, subscribes to resilientApiClient degraded state updates,
 * and seeds the reactive alert store.
 */
export function LiveDataProvider({ children }: { children: React.ReactNode }) {
  const queryClient = useQueryClient();
  const seed = useAlertStore((s) => s.seed);
  const add = useAlertStore((s) => s.add);

  useEffect(() => {
    let cancelled = false;

    // Seed the reactive alert store from initial snapshot
    void getApiClient()
      .getAlerts()
      .then((alerts) => {
        if (!cancelled) seed(alerts);
      });

    // Subscribe to resilience layer degraded state
    const unsubscribeDegraded = subscribeToDegradedState((degradedMethods) => {
      useAlertStore.getState().setSystemDegraded(degradedMethods.size > 0, [...degradedMethods]);
    });

    const offTick = on('tick', ({ keys }) => {
      keys.forEach((key) => {
        queryClient.invalidateQueries({ queryKey: [key], exact: false });
      });
    });

    const offAlert = on('alert', (alert) => {
      recordAlert(alert);
      add(alert, Date.now());
      queryClient.invalidateQueries({ queryKey: ['alerts'], exact: false });
    });

    startSimulator();

    return () => {
      cancelled = true;
      offTick();
      offAlert();
      unsubscribeDegraded();
      stopSimulator();
    };
  }, [queryClient, seed, add]);

  return <>{children}</>;
}
