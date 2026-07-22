import { useCallback, useEffect, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { getApiClient } from '@/api/apiClient';
import type { ReportCertificate } from '@/types';

const api = getApiClient();

/**
 * Drives an async report/certificate generation job: kicks it off, then polls
 * progress until complete. Mirrors the platform's ~5s generation target.
 */
export function useReportJob() {
  const queryClient = useQueryClient();
  const [job, setJob] = useState<ReportCertificate | null>(null);
  const pollRef = useRef<ReturnType<typeof setInterval>>();

  const clear = () => {
    if (pollRef.current) clearInterval(pollRef.current);
  };

  const generate = useCallback(
    async (kind: ReportCertificate['kind'], title: string) => {
      clear();
      const started = await api.generateReport(kind, title);
      setJob(started);
      pollRef.current = setInterval(async () => {
        const latest = await api.getReport(started.id);
        if (latest) {
          setJob({ ...latest });
          if (latest.status !== 'generating') {
            clear();
            queryClient.invalidateQueries({ queryKey: ['reports'] });
          }
        }
      }, 400);
    },
    [queryClient],
  );

  useEffect(() => () => clear(), []);

  const reset = useCallback(() => {
    clear();
    setJob(null);
  }, []);

  return { job, generate, reset, isRunning: job?.status === 'generating' };
}
