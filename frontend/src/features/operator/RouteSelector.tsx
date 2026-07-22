import { useRoutes } from '@/hooks/queries';
import { useSelectionStore } from '@/store/selectionStore';
import { cn } from '@/lib/cn';

/** Route picker — changing it re-fetches gauge + recommendation together. */
export function RouteSelector() {
  const { data: routes } = useRoutes();
  const routeId = useSelectionStore((s) => s.routeId);
  const setRoute = useSelectionStore((s) => s.setRoute);

  if (!routes) {
    return <div className="h-9 w-56 animate-pulse rounded-sm bg-elevated/60" />;
  }

  return (
    <label className="flex items-center gap-2">
      <span className="eyebrow hidden sm:inline">Route</span>
      <div className="relative">
        <select
          value={routeId}
          onChange={(e) => setRoute(e.target.value)}
          className={cn(
            'appearance-none rounded-sm border border-hairline bg-elevated py-2 pl-3 pr-9 font-mono text-2xs uppercase tracking-wider text-ink',
            'hover:border-mute focus:border-signal',
          )}
          aria-label="Select shipping route"
        >
          {routes.map((r) => (
            <option key={r.id} value={r.id}>
              {r.label}
            </option>
          ))}
        </select>
        <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 font-mono text-2xs text-mute">
          ▾
        </span>
      </div>
    </label>
  );
}
