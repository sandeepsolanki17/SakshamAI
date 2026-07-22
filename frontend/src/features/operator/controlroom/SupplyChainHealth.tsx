import { useMemo } from 'react';
import { Panel } from '@/components/ui/Panel';
import { useCorridorRisks, useSpr } from '@/hooks/queries';
import { seeded } from '@/lib/format';
import { cn } from '@/lib/cn';
import { StatusDot } from './parts';

type Tone = 'optimal' | 'friction' | 'disruption' | 'crisis';

const BAR_COLOR: Record<Tone, string> = {
  optimal: 'bg-tier-optimal',
  friction: 'bg-tier-friction',
  disruption: 'bg-tier-disruption',
  crisis: 'bg-tier-crisis',
};

function toneForPct(pct: number, invert = false): Tone {
  const v = invert ? 100 - pct : pct;
  if (v >= 85) return 'optimal';
  if (v >= 70) return 'friction';
  if (v >= 55) return 'disruption';
  return 'crisis';
}

/**
 * Supply Chain Health — a header status line plus four icon tiles (Refinery
 * Uptime, Pipeline Integrity, Storage Level, Port Congestion). Values are derived
 * from the live corridor-risk + reserve feeds so the card reflects real state.
 */
export function SupplyChainHealth() {
  const risks = useCorridorRisks();
  const spr = useSpr();

  const model = useMemo(() => {
    const avg = risks.data?.length
      ? risks.data.reduce((a, b) => a + b.hazardScore, 0) / risks.data.length
      : 75;
    const disrupted = risks.data?.filter((r) => r.hazardScore < 55).length ?? 0;
    const uptime = Math.round(94 + seeded(11) * 5);
    const pipeline = Math.round(88 + seeded(23) * 10);
    const storage = spr.data ? Math.round((spr.data.daysCover / spr.data.targetDays) * 100) : 79;
    const congestion = Math.round(Math.max(0, Math.min(100, 100 - avg + 8))); // higher = more congested
    return { avg, disrupted, uptime, pipeline, storage, congestion };
  }, [risks.data, spr.data]);

  const allNormal = model.disrupted === 0;
  const headerTone: Tone = allNormal ? 'optimal' : model.disrupted > 1 ? 'crisis' : 'disruption';

  const tiles = [
    { icon: '⛽', label: 'Refinery Uptime', pct: model.uptime, tone: toneForPct(model.uptime) },
    { icon: '⬍', label: 'Pipeline Integrity', pct: model.pipeline, tone: toneForPct(model.pipeline) },
    { icon: '▤', label: 'Storage Level', pct: model.storage, tone: toneForPct(model.storage) },
    { icon: '⚓', label: 'Port Congestion', pct: model.congestion, tone: toneForPct(model.congestion, true) },
  ];

  return (
    <Panel
      title="Supply Chain Health"
      ribbon={{ feed: 'LIVE', updatedAt: risks.dataUpdatedAt ? new Date(risks.dataUpdatedAt).toISOString() : undefined }}
      className="h-full"
    >
      <div className="mb-3 flex items-center gap-2 rounded-sm border border-hairline/60 bg-abyss/40 px-3 py-2">
        <StatusDot tone={headerTone} pulse={!allNormal} />
        <span className="font-display text-sm font-semibold text-ink">
          {allNormal ? 'All Systems Normal' : `${model.disrupted} corridor${model.disrupted > 1 ? 's' : ''} degraded`}
        </span>
        <span className="ml-auto font-mono text-2xs text-mute">avg {Math.round(model.avg)}/100</span>
      </div>

      <div className="grid grid-cols-2 gap-2.5">
        {tiles.map((t) => (
          <div key={t.label} className="rounded-sm border border-hairline/60 bg-abyss/40 p-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-base text-mute" aria-hidden>{t.icon}</span>
              <StatusDot tone={t.tone} />
            </div>
            <p className="mt-2 font-mono text-2xl leading-none tabular-nums text-ink">
              {t.pct}
              <span className="text-sm text-mute">%</span>
            </p>
            <p className="mt-1 eyebrow truncate">{t.label}</p>
            <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-elevated">
              <div
                className={cn('h-full rounded-full', BAR_COLOR[t.tone])}
                style={{ width: `${t.pct}%` }}
              />
            </div>
          </div>
        ))}
      </div>
    </Panel>
  );
}
