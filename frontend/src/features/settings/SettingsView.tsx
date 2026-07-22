import { Page, PageHeader } from '@/components/layout/PageHeader';
import { Panel } from '@/components/ui/Panel';
import { Wordmark } from '@/components/brand/Wordmark';
import { useThemeStore, type Theme } from '@/store/themeStore';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { cn } from '@/lib/cn';

export function SettingsView() {
  const theme = useThemeStore((s) => s.theme);
  const setTheme = useThemeStore((s) => s.set);
  const reduced = useReducedMotion();

  return (
    <Page>
      <PageHeader eyebrow="Preferences" title="Settings" />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel title="Appearance">
          <p className="mb-3 text-xs text-haze">
            Both themes are fully designed for command use — dark for operations rooms, light for
            daylight/briefing settings.
          </p>
          <div className="grid grid-cols-2 gap-3">
            {(['dark', 'light'] as Theme[]).map((t) => (
              <button
                key={t}
                onClick={() => setTheme(t)}
                aria-pressed={theme === t}
                className={cn(
                  'rounded-sm border p-3 text-left transition-colors',
                  theme === t ? 'border-beacon shadow-glow' : 'border-rule hover:border-haze',
                )}
              >
                <ThemeSwatch variant={t} />
                <div className="mt-2 flex items-center justify-between">
                  <span className="font-mono text-2xs uppercase tracking-wider text-ink">{t} mode</span>
                  {theme === t && <span className="font-mono text-2xs text-beacon">● active</span>}
                </div>
              </button>
            ))}
          </div>
        </Panel>

        <Panel title="Accessibility & Motion">
          <ul className="space-y-3 text-xs">
            <Row label="Reduced motion" value={reduced ? 'On (respected)' : 'Off'} tone={reduced ? 'ok' : undefined} />
            <Row label="Contrast" value="WCAG 2.1 AA · both themes" />
            <Row label="Keyboard focus" value="Visible beacon ring" />
          </ul>
          <p className="mt-3 font-mono text-2xs leading-relaxed text-haze">
            Motion follows your OS “reduce motion” setting — the globe stops rotating, the gauge
            stops sweeping, and hero effects fall back to static.
          </p>
        </Panel>

        <Panel title="About" className="lg:col-span-2">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <Wordmark size="md" withTagline />
              <p className="mt-3 max-w-xl text-xs leading-relaxed text-haze">
                Fuses geopolitical, maritime, price and refinery intelligence into a single live
                hazard picture. This is a prototype running on simulated data — not connected to
                live operational systems.
              </p>
            </div>
            <div className="shrink-0 font-mono text-2xs text-haze">
              <div>React · TypeScript · Vite</div>
              <div>Mapbox GL · TanStack Query</div>
              <div>Recharts · Framer Motion</div>
            </div>
          </div>
        </Panel>
      </div>
    </Page>
  );
}

function ThemeSwatch({ variant }: { variant: Theme }) {
  const dark = variant === 'dark';
  // Literal hexes on purpose: these swatches DEPICT the two fixed themes, so they
  // must show each palette regardless of the active theme. Dark row: Crude bg /
  // Graphite panel / Bone text / Sodium accent. Light row: Ash bg / warm-white
  // panel / Espresso ink / Sodium-deep accent. The dual "marigold" accent is
  // gone — a single Sodium accent bar only.
  return (
    <div
      className="flex h-16 items-center gap-1.5 rounded-sm border p-2"
      style={{
        background: dark ? '#0D0B08' : '#E6E2D9',
        borderColor: dark ? '#3A2F23' : '#C4BBA9',
      }}
    >
      <div className="h-full w-2 rounded-sm" style={{ background: dark ? '#FF9E2C' : '#A85F08' }} />
      <div className="flex flex-1 flex-col gap-1">
        <div className="h-2 w-3/4 rounded-full" style={{ background: dark ? '#F2EBDD' : '#241C12' }} />
        <div className="h-2 w-1/2 rounded-full" style={{ background: dark ? '#A99A83' : '#6E6250' }} />
        <div className="h-2 w-1/3 rounded-full" style={{ background: dark ? '#FF9E2C' : '#A85F08' }} />
      </div>
    </div>
  );
}

function Row({ label, value, tone }: { label: string; value: string; tone?: 'ok' }) {
  return (
    <li className="flex items-center justify-between border-b border-rule/50 pb-2">
      <span className="text-haze">{label}</span>
      <span className={cn('font-mono text-2xs', tone === 'ok' ? 'text-tier-optimal' : 'text-ink')}>{value}</span>
    </li>
  );
}
