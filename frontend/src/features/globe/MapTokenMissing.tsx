import { Wordmark } from '@/components/brand/Wordmark';
import { Spotlight } from '@/components/fx/Spotlight';

/** Shown when VITE_MAPBOX_TOKEN is absent — keeps the globe route graceful. */
export function MapTokenMissing() {
  return (
    <div className="jali relative flex h-full items-center justify-center overflow-hidden bg-abyss p-6">
      <Spotlight className="-top-40 left-1/4" />
      <div className="relative z-10 max-w-md rounded-sm border border-rule bg-hull/80 p-6 text-center backdrop-blur">
        <Wordmark size="md" className="justify-center" />
        <h1 className="mt-4 font-display text-lg font-bold text-ink">Mapbox token required</h1>
        <p className="mt-2 text-sm leading-relaxed text-haze">
          The 3D globe needs a Mapbox public token. Add it to the project's{' '}
          <code className="rounded bg-steel px-1 font-mono text-2xs text-beacon">.env</code>:
        </p>
        <pre className="mt-3 overflow-x-auto rounded-sm border border-rule bg-abyss p-3 text-left font-mono text-2xs text-ink">
          VITE_MAPBOX_TOKEN=pk.your_token_here
        </pre>
        <p className="mt-3 text-2xs text-haze">
          Get a free token at{' '}
          <span className="text-beacon">account.mapbox.com/access-tokens</span>, then restart the
          dev server. The rest of the app works without it.
        </p>
      </div>
    </div>
  );
}
