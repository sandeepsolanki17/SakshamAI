import { useState, useEffect } from 'react';
import { cn } from '@/lib/cn';
import { useAuthStore } from '@/store/authStore';

// Real facility photos
const FACILITY_IMAGES: Record<string, string> = {
  jamnagar: '/refinery-photos/jamnagar.jpg',
  vadinar: '/refinery-photos/vadinar.jpg',
  mundra: '/refinery-photos/mundra.jpg',
  cochin: '/refinery-photos/cochin.jpg',
  paradip: '/refinery-photos/paradip.jpg',
};

/**
 * Satellite-style imagery for a refinery node. Expects an optional user-supplied
 * photo at public/refineries/<id>.jpg; falls back to a stylized satellite tile.
 */
export function RefineryImage({
  plantId,
  label,
  className,
}: {
  plantId: string;
  label?: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);
  const user = useAuthStore((s) => s.user);
  
  const isManager = user?.role === 'refinery_manager';
  const mappedUrl = FACILITY_IMAGES[plantId];
  const imgSrc = isManager && mappedUrl ? mappedUrl : `/refineries/${plantId}.jpg`;

  useEffect(() => {
    setFailed(false);
  }, [imgSrc]);

  return (
    <div className={cn('relative overflow-hidden rounded-sm bg-abyss', className)}>
      {!failed ? (
        <img
          src={imgSrc}
          alt={label ? `${label} satellite view` : 'Refinery satellite view'}
          loading="lazy"
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <SatelliteTile />
      )}
      {label && (
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-abyss/90 to-transparent p-2">
          <span className="font-mono text-2xs uppercase tracking-wider text-ink">{label}</span>
        </div>
      )}
      <span className="absolute right-1.5 top-1.5 flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-beacon">
        <span className="h-1 w-1 animate-pulse rounded-full bg-beacon" aria-hidden />
        SAT
      </span>
    </div>
  );
}

function SatelliteTile() {
  return (
    <div className="jali h-full w-full bg-gradient-to-br from-steel via-hull to-abyss">
      <svg viewBox="0 0 200 120" className="h-full w-full opacity-70" fill="none" aria-hidden>
        {/* tank farm rings */}
        {[
          [40, 50], [72, 46], [58, 78], [96, 66], [128, 50], [160, 72], [140, 92],
        ].map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r={i % 2 ? 9 : 12} stroke="rgb(var(--c-beacon))" strokeOpacity="0.4" strokeWidth="1" />
        ))}
        {/* pipelines */}
        <path d="M10 100 H190 M20 30 V110 M110 20 V110" stroke="rgb(var(--c-rule))" strokeWidth="1" />
        <rect x="150" y="20" width="34" height="18" stroke="rgb(var(--c-beacon))" strokeOpacity="0.4" strokeWidth="1" />
      </svg>
    </div>
  );
}
