import { useEffect, useState } from 'react';
import { useAlertStore } from '@/store/alertStore';

/** Degraded mode is announced only while a degraded alert is genuinely fresh. */
const DEGRADED_WINDOW_MS = 3 * 60_000;

export function DegradedBanner() {
  const systemDegraded = useAlertStore((s) => s.systemDegraded);
  const alerts = useAlertStore((s) => s.alerts);

  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((n) => n + 1), 30_000);
    return () => clearInterval(t);
  }, []);

  const cutoff = Date.now() - DEGRADED_WINDOW_MS;
  const degradedAlert = alerts.some(
    (a) => a.degraded && !a.resolved && new Date(a.createdAt).getTime() > cutoff,
  );

  if (!systemDegraded && !degradedAlert) return null;

  return (
    <div
      role="status"
      className="flex items-center justify-center gap-2 border-b border-tier-friction/40 bg-tier-friction/10 px-4 py-1.5 font-mono text-2xs uppercase tracking-ribbon text-tier-friction"
    >
      <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-tier-friction" aria-hidden />
      Coordinator running on partial data — scores shown with reduced confidence
    </div>
  );
}
