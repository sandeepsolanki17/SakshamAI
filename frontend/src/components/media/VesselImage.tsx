import { useState } from 'react';
import type { Vessel } from '@/types';
import { cn } from '@/lib/cn';

// Expected user-supplied photos (drop into public/vessels/). Falls back to a
// stylized SVG silhouette when the file is absent, so the UI is complete either way.
const FILE: Record<Vessel['vesselClass'], string> = {
  VLCC: '/vessels/vlcc.jpg',
  Suezmax: '/vessels/suezmax.jpg',
  Aframax: '/vessels/aframax.jpg',
  Panamax: '/vessels/panamax.jpg',
  LNG: '/vessels/lng.jpg',
};

export function VesselImage({
  vesselClass,
  className,
}: {
  vesselClass: Vessel['vesselClass'];
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={cn('relative overflow-hidden bg-abyss', className)}>
      {!failed ? (
        <img
          src={FILE[vesselClass]}
          alt={`${vesselClass} tanker`}
          loading="lazy"
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <VesselSilhouette vesselClass={vesselClass} />
      )}
      <span className="absolute bottom-1 right-1.5 font-mono text-[10px] uppercase tracking-wider text-haze/80">
        {vesselClass}
      </span>
    </div>
  );
}

/** On-brand HUD silhouette shown until a real photo is supplied. */
function VesselSilhouette({ vesselClass }: { vesselClass: Vessel['vesselClass'] }) {
  const isLng = vesselClass === 'LNG';
  return (
    <div className="jali flex h-full w-full items-center justify-center bg-gradient-to-b from-steel to-abyss">
      <svg viewBox="0 0 200 70" className="w-4/5" fill="none" aria-hidden>
        <line x1="0" y1="52" x2="200" y2="52" stroke="rgb(var(--c-beacon))" strokeOpacity="0.35" />
        <path
          d="M12 52 L188 52 L176 62 L26 62 Z"
          fill="rgb(var(--c-steel))"
          stroke="rgb(var(--c-beacon))"
          strokeWidth="1.2"
        />
        {isLng ? (
          <>
            <circle cx="70" cy="42" r="11" fill="rgb(var(--c-hull))" stroke="rgb(var(--c-beacon))" strokeWidth="1.2" />
            <circle cx="100" cy="42" r="11" fill="rgb(var(--c-hull))" stroke="rgb(var(--c-beacon))" strokeWidth="1.2" />
            <circle cx="130" cy="42" r="11" fill="rgb(var(--c-hull))" stroke="rgb(var(--c-beacon))" strokeWidth="1.2" />
          </>
        ) : (
          <rect x="52" y="40" width="96" height="12" fill="rgb(var(--c-hull))" stroke="rgb(var(--c-beacon))" strokeWidth="1" />
        )}
        <rect x="150" y="30" width="20" height="22" fill="rgb(var(--c-hull))" stroke="rgb(var(--c-beacon))" strokeWidth="1" />
        <line x1="163" y1="18" x2="163" y2="30" stroke="rgb(var(--c-beacon))" strokeWidth="1" />
      </svg>
    </div>
  );
}
