import { motion } from 'framer-motion';
import { Panel } from '@/components/ui/Panel';
import { DataState } from '@/components/ui/states';
import { useRecommendation } from '@/hooks/queries';
import { fmtUsd } from '@/lib/format';
import { cn } from '@/lib/cn';
import { useReducedMotion } from '@/lib/useReducedMotion';
import type { CompatibilityVerdict } from '@/types';

const VERDICT_STYLE: Record<CompatibilityVerdict['verdict'], string> = {
  pass: 'text-tier-optimal border-tier-optimal/40',
  marginal: 'text-tier-friction border-tier-friction/40',
  fail: 'text-tier-crisis border-tier-crisis/40',
};

export function RecommendationPanel({ routeId }: { routeId: string }) {
  const rec = useRecommendation(routeId);
  const reduced = useReducedMotion();

  return (
    <Panel
      title="Recommendation Agent"
      ribbon={{ feed: 'LIVE', updatedAt: rec.data?.generatedAt }}
      className="h-full"
    >
      <DataState
        isLoading={rec.isLoading}
        isError={rec.isError}
        data={rec.data}
        onRetry={() => rec.refetch()}
        errorMessage="Recommendation service did not respond."
      >
        {(data) => (
          <div className="space-y-4">
            <div>
              <p className="eyebrow mb-1">
                {data.plantName} · Recommended action
              </p>
              <h3 className="font-display text-base font-semibold leading-snug text-ink">
                {data.headline}
              </h3>
              <p className="mt-1.5 text-xs leading-relaxed text-mute">{data.rationale}</p>
            </div>

            <div>
              <p className="eyebrow mb-2">Ranked compatible crude options</p>
              <div className="space-y-2">
                {data.options.map((o, i) => (
                  <motion.div
                    key={o.crudeId}
                    initial={reduced ? { opacity: 0 } : { opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: reduced ? 0 : i * 0.05 }}
                    className="rounded-sm border border-hairline bg-void/40 p-3"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-2xs text-mute">
                            {String(i + 1).padStart(2, '0')}
                          </span>
                          <span className="truncate font-display text-sm font-semibold text-ink">
                            {o.crudeName}
                          </span>
                        </div>
                        <p className="mt-0.5 font-mono text-2xs uppercase tracking-wider text-mute">
                          {o.source}
                        </p>
                      </div>
                      <span
                        className={cn(
                          'shrink-0 rounded-sm border px-2 py-0.5 font-mono text-2xs uppercase tracking-wider',
                          VERDICT_STYLE[o.verdict],
                        )}
                      >
                        {o.verdict}
                      </span>
                    </div>

                    {/* Match score bar */}
                    <div className="mt-2.5">
                      <div className="flex items-center justify-between font-mono text-2xs text-mute">
                        <span>Match</span>
                        <span className="text-ink">{o.matchScore}%</span>
                      </div>
                      <div className="mt-1 h-1 overflow-hidden rounded-full bg-elevated">
                        <motion.div
                          className="h-full rounded-full bg-signal"
                          initial={reduced ? false : { width: 0 }}
                          animate={{ width: `${o.matchScore}%` }}
                          transition={{ duration: 0.8, ease: 'easeOut' }}
                        />
                      </div>
                    </div>

                    <div className="mt-2.5 grid grid-cols-2 gap-2 font-mono text-2xs">
                      <span className="text-mute">
                        ETA <span className="text-ink">{o.etaDays}d</span>
                      </span>
                      <span className="text-right text-mute">
                        <span className="text-ink">{fmtUsd(o.pricePerBbl)}</span>/bbl
                      </span>
                    </div>

                    {o.premiumAvoided != null && (
                      <div className="mt-2 border-t border-hairline/40 pt-2 flex items-center justify-between font-mono text-2xs">
                        <span className="text-mute">Est. premium avoided:</span>
                        <span className="text-tier-optimal font-semibold">{fmtUsd(o.premiumAvoided)}</span>
                      </div>
                    )}
                  </motion.div>
                ))}
              </div>
            </div>

            {data.historicalCases.length > 0 && (
              <div>
                <p className="eyebrow mb-2">Similar historical cases</p>
                <div className="space-y-1.5">
                  {data.historicalCases.map((c) => (
                    <div key={c.id} className="flex items-center justify-between gap-2 rounded-sm border border-hairline/60 bg-void/30 px-2.5 py-1.5">
                      <span className="min-w-0 truncate text-2xs text-ink">
                        {c.title} <span className="text-mute">· {c.year}</span>
                      </span>
                      <span className="shrink-0 font-mono text-2xs text-signal">
                        {(c.similarity * 100).toFixed(0)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </DataState>
    </Panel>
  );
}
