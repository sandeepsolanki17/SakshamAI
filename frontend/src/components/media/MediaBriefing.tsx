import { useState } from 'react';
import { Panel } from '@/components/ui/Panel';
import { RefineryImage } from './RefineryImage';
import { PLANTS } from '@/mocks/data/refineries';

/**
 * Live Media Briefing — looped shipping-lane footage alongside satellite-style
 * imagery for refinery nodes. Drop a clip at public/briefing.mp4; a stylized
 * fallback renders until then.
 */
export function MediaBriefing() {
  const [videoFailed, setVideoFailed] = useState(false);
  const nodes = PLANTS.slice(0, 3);

  return (
    <Panel
      title="Live Media Briefing"
      ribbon={{ feed: 'LIVE', extra: ['SHIPPING LANES'] }}
      className="h-full"
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="relative aspect-video overflow-hidden rounded-sm border border-rule bg-abyss">
          {!videoFailed ? (
            <video
              src="/briefing.mp4"
              autoPlay
              loop
              muted
              playsInline
              className="h-full w-full object-cover"
              onError={() => setVideoFailed(true)}
            />
          ) : (
            <LaneFallback />
          )}
          <div className="pointer-events-none absolute left-2 top-2 flex items-center gap-1.5 rounded-sm border border-rule bg-abyss/70 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-tier-crisis backdrop-blur">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-tier-crisis" aria-hidden />
            LIVE
          </div>
          <span className="pointer-events-none absolute bottom-2 left-2 font-mono text-[10px] uppercase tracking-wider text-haze">
            Strait of Hormuz · traffic feed
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 sm:grid-cols-1">
          {nodes.map((p) => (
            <RefineryImage key={p.id} plantId={p.id} label={p.name} className="aspect-video sm:aspect-[3/1]" />
          ))}
        </div>
      </div>
    </Panel>
  );
}

/** Animated shipping-lane fallback shown until a clip is supplied. */
function LaneFallback() {
  return (
    <div className="jali relative h-full w-full bg-gradient-to-br from-steel via-hull to-abyss">
      <svg viewBox="0 0 320 180" className="h-full w-full" fill="none" aria-hidden>
        <path d="M-10 130 Q 160 60 330 120" stroke="rgb(var(--c-beacon))" strokeOpacity="0.3" strokeWidth="1.5" strokeDasharray="6 6" />
        <path d="M-10 150 Q 160 90 330 150" stroke="rgb(var(--c-rule))" strokeWidth="1" strokeDasharray="4 8" />
        {[0, 1, 2, 3].map((i) => (
          <circle key={i} r="3" fill="rgb(var(--c-beacon))">
            <animateMotion dur={`${6 + i * 1.5}s`} repeatCount="indefinite" path="M-10 130 Q 160 60 330 120" begin={`${i * 1.4}s`} />
          </circle>
        ))}
        <circle cx="240" cy="70" r="4" fill="rgb(var(--c-tier-crisis))">
          <animate attributeName="opacity" values="1;0.3;1" dur="1.6s" repeatCount="indefinite" />
        </circle>
      </svg>
    </div>
  );
}
