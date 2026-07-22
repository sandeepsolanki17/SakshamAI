import { Section } from './Reveal';
import { SvgNetworkScene } from '@/viz/SvgNetworkScene';
import { FACILITIES } from '@/mocks/data/facilities';
import { useCorridorRisks } from '@/hooks/queries';

/**
 * NETWORK — the corridor plate, rebuilt map-dominant.
 * The map is the section: a full-bleed, immersive drawing that fills the
 * viewport. Instruments (corridor hazard, legend, register) sit on top of
 * it as a floating HUD column — the same visual grammar as the Operator
 * Board, at landing-page register. The single question this section
 * answers: "Why does India's energy security depend on these corridors?"
 */
export function NetworkPlate() {
  const risks = useCorridorRisks();

  const refineries = FACILITIES.filter((f) => f.type === 'refinery');
  const ports = FACILITIES.filter((f) => f.type === 'port');
  const lng = FACILITIES.filter((f) => f.type === 'lng');

  return (
    <Section id="network" className="border-t border-rule bg-abyss">
      {/* Section head — held tight so the map dominates the viewport */}
      <header className="mx-auto max-w-[1400px] px-4 pb-5 pt-16 md:pt-20">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="max-w-2xl">
            <p className="font-mono text-[10px] uppercase tracking-ribbon text-signal">
              03 · The network
            </p>
            <h2 className="mt-2 font-display text-3xl font-bold tracking-tight text-ink md:text-4xl">
              88% of India's crude arrives by sea.
              <span className="block text-haze">Six corridors carry it.</span>
            </h2>
            <p className="mt-3 max-w-xl font-mono text-xs leading-relaxed text-haze">
              {refineries.length} refineries, {ports.length} crude &amp; product ports,{' '}
              {lng.length} LNG terminals — the physical network SakshamAI watches. A single
              Hormuz stall cascades within hours; the drawing below is the same live model
              the operators see.
            </p>
          </div>
          <div className="hidden shrink-0 flex-col items-end gap-1 font-mono text-[10px] uppercase tracking-ribbon text-haze md:flex">
            <span>FIG. 03-A · NATIONAL ENERGY CORRIDOR NETWORK</span>
            <span>DATUM WGS-84 · SCHEMATIC · NOT FOR NAVIGATION</span>
          </div>
        </div>
      </header>

      {/* Immersive plate — the map is the section. bg matches the SVG ocean base
          (abyss) so there is no rectangular seam; soft top/bottom gradients let
          the visualization dissolve into the surrounding section instead of a
          hard border line. */}
      <div className="relative bg-abyss">
        {/* Top + bottom fade into the section, replacing the old hard border-y */}
        <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 z-10 h-10 bg-gradient-to-b from-abyss to-transparent" />
        <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-16 bg-gradient-to-t from-abyss to-transparent" />
        {/* The drawing: near-viewport height, edge-to-edge horizontally */}
        <div className="relative h-[80vh] min-h-[600px] w-full bg-abyss">
          <SvgNetworkScene mode="ambient" className="absolute inset-0" />

          {/* Depth wash so overlay HUD stays readable without dimming the map */}
          <div
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-0 hidden w-[420px] bg-gradient-to-l from-abyss/85 via-abyss/40 to-transparent lg:block"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-abyss/70 to-transparent"
          />

          {/* Plate framing */}
          <PlateTick corner="tl" />
          <PlateTick corner="tr" />
          <PlateTick corner="bl" />
          <PlateTick corner="br" />

          {/* SLOC rationale — top-left, over the ocean field */}
          <div className="pointer-events-none absolute left-5 top-5 max-w-[16rem] rounded-sm border border-rule-hi/70 bg-abyss/70 px-3.5 py-2.5 shadow-e1 backdrop-blur-md">
            <p className="font-mono text-[9px] uppercase tracking-ribbon text-signal">
              Sea lines of communication
            </p>
            <p className="mt-1 font-mono text-[11px] leading-relaxed text-ink/90">
              Hormuz · Bab-el-Mandeb · Malacca — three chokepoints, one dependency.
            </p>
          </div>

          {/* Scale / attribution — bottom-left */}
          <div className="pointer-events-none absolute bottom-4 left-5 flex items-center gap-3 font-mono text-[9px] uppercase tracking-ribbon text-haze">
            <span className="rounded-sm border border-rule-hi/50 bg-abyss/70 px-2 py-0.5 backdrop-blur-sm">
              LIVE MODEL · TICK 60s
            </span>
            <span>SAK-NET-003 · REV 05</span>
          </div>

          {/* Instrument HUD — floats on top of the map on lg+, stacks below on smaller */}
          <aside
            className="pointer-events-auto absolute right-4 top-4 hidden max-h-[calc(80vh-2rem)] w-[340px] flex-col overflow-hidden rounded-sm border border-rule-hi/80 bg-abyss/85 shadow-e2 backdrop-blur-md lg:flex"
            aria-label="Corridor instruments"
          >
            <HudColumn risks={risks} refineries={refineries} ports={ports} lng={lng} />
          </aside>
        </div>

        {/* Small-screen instrument column — same content, stacked */}
        <aside className="border-t border-rule bg-hull lg:hidden" aria-label="Corridor instruments (mobile)">
          <HudColumn risks={risks} refineries={refineries} ports={ports} lng={lng} />
        </aside>
      </div>

      {/* Title strip — carries the schematic register into the map plate */}
      <div className="mx-auto max-w-[1400px] px-4 pb-16 md:pb-20">
        <div className="mt-px grid grid-cols-2 gap-px border border-rule-hi bg-rule md:grid-cols-6">
          <TitleCell k="Title" v="Energy corridor network — overview" wide />
          <TitleCell k="Doc" v="SAK-NET-003" />
          <TitleCell k="Rev" v="05" />
          <TitleCell k="Drawn" v="FUSION AGENT" />
          <TitleCell k="Sheet" v="1 of 1" />
        </div>
      </div>
    </Section>
  );
}

/* ------------------------------------------------------------------ */
/* HUD column                                                          */
/* ------------------------------------------------------------------ */

interface HudProps {
  risks: ReturnType<typeof useCorridorRisks>;
  refineries: typeof FACILITIES;
  ports: typeof FACILITIES;
  lng: typeof FACILITIES;
}

function HudColumn({ risks, refineries, ports, lng }: HudProps) {
  return (
    <>
      {/* Corridor hazard — first, because it's the answer */}
      <div className="border-b border-rule-hi/60 px-4 py-3.5">
        <div className="mb-3 flex items-center justify-between">
          <p className="font-mono text-[10px] uppercase tracking-ribbon text-haze">
            Corridor hazard
          </p>
          <span className="flex items-center gap-1.5 font-mono text-[9px] uppercase tracking-ribbon text-signal">
            <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-signal" />
            live
          </span>
        </div>
        <ul className="space-y-2.5">
          {(risks.data ?? []).map((r) => {
            const key = scoreKey(r.hazardScore);
            return (
              <li key={r.corridorId}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="font-mono text-[10.5px] uppercase tracking-wide text-ink">
                    {r.name}
                  </span>
                  <span className="display-expanded font-mono text-xs tabular-nums text-ink">
                    {r.hazardScore}
                  </span>
                </div>
                <div className="mt-1.5 h-[3px] w-full overflow-hidden rounded-full bg-rule/60">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{
                      width: `${r.hazardScore}%`,
                      background: `rgb(var(--c-tier-${key}))`,
                    }}
                    aria-hidden
                  />
                </div>
                <span className="sr-only">{key}</span>
              </li>
            );
          })}
        </ul>
        {!risks.data && (
          <p className="font-mono text-[10px] text-haze">Acquiring…</p>
        )}
      </div>

      {/* Legend — compact */}
      <div className="border-b border-rule-hi/60 px-4 py-3.5">
        <p className="mb-2.5 font-mono text-[10px] uppercase tracking-ribbon text-haze">
          Legend
        </p>
        <LegendRow
          swatch={<line x1="0" y1="4" x2="26" y2="4" stroke="rgb(var(--c-beacon))" strokeWidth="1.6" />}
          label="Sea line (SLOC)"
        />
        <LegendRow
          swatch={<line x1="0" y1="4" x2="26" y2="4" stroke="rgb(var(--c-cat-1))" strokeWidth="1.2" strokeDasharray="5 3" />}
          label="Crude / product pipeline"
        />
        <LegendRow
          swatch={<line x1="0" y1="4" x2="26" y2="4" stroke="rgb(var(--c-cat-2))" strokeWidth="1.2" strokeDasharray="1 2.5 4 2.5" />}
          label="Rail movement"
        />
        <div className="my-2 h-px w-full bg-rule/60" />
        <LegendRow
          swatch={
            <>
              <circle cx="4" cy="4" r="2.6" fill="none" stroke="rgb(var(--c-beacon))" strokeWidth="1" />
              <circle cx="4" cy="4" r="0.9" fill="rgb(var(--c-beacon))" />
            </>
          }
          label={`Refinery · ${refineries.length}`}
        />
        <LegendRow
          swatch={<rect x="1.5" y="1.5" width="5" height="5" fill="none" stroke="rgb(var(--c-cat-1))" strokeWidth="1.1" />}
          label={`Crude / product port · ${ports.length}`}
        />
        <LegendRow
          swatch={<polygon points="4,1 7,6.5 1,6.5" fill="none" stroke="rgb(var(--c-cat-4))" strokeWidth="1.1" />}
          label={`LNG terminal · ${lng.length}`}
        />
      </div>

      {/* Installation register */}
      <div className="flex-1 overflow-y-auto px-4 py-3.5">
        <p className="mb-2.5 font-mono text-[10px] uppercase tracking-ribbon text-haze">
          Installation register
        </p>
        <table className="w-full">
          <caption className="sr-only">Major installations with indicative capacity</caption>
          <tbody>
            {[...refineries.slice(0, 6), ports[0], ports[1], lng[0]]
              .filter(Boolean)
              .map((f) => (
                <tr key={f.id} className="border-b border-rule/50 last:border-b-0">
                  <td className="py-1.5 pr-2 font-mono text-[10.5px] uppercase text-ink">
                    {f.short}
                  </td>
                  <td className="py-1.5 pr-2 font-mono text-[9px] uppercase text-haze">
                    {f.type}
                  </td>
                  <td className="py-1.5 text-right font-mono text-[10px] tabular-nums text-haze">
                    {f.throughput}
                  </td>
                </tr>
              ))}
          </tbody>
        </table>
        <p className="mt-3 font-mono text-[9px] uppercase tracking-wider text-haze/80">
          Indicative public figures · full register in the platform
        </p>
      </div>
    </>
  );
}

function scoreKey(score: number): string {
  if (score >= 85) return 'optimal';
  if (score >= 65) return 'friction';
  if (score >= 40) return 'disruption';
  return 'crisis';
}

function LegendRow({ swatch, label }: { swatch: React.ReactNode; label: string }) {
  return (
    <div className="mb-1.5 flex items-center gap-2 last:mb-0">
      <svg width="26" height="9" viewBox="0 0 26 9" aria-hidden className="shrink-0">
        {swatch}
      </svg>
      <span className="font-mono text-[10px] uppercase tracking-wide text-haze">{label}</span>
    </div>
  );
}

function TitleCell({ k, v, wide }: { k: string; v: string; wide?: boolean }) {
  return (
    <div className={`bg-hull px-3 py-2 ${wide ? 'col-span-2' : ''}`}>
      <p className="font-mono text-[9px] uppercase tracking-ribbon text-haze">{k}</p>
      <p className="mt-0.5 font-mono text-[10px] uppercase tracking-wide text-ink">{v}</p>
    </div>
  );
}

function PlateTick({ corner }: { corner: 'tl' | 'tr' | 'bl' | 'br' }) {
  const pos = {
    tl: 'left-2 top-2 border-l border-t',
    tr: 'right-2 top-2 border-r border-t',
    bl: 'left-2 bottom-2 border-l border-b',
    br: 'right-2 bottom-2 border-r border-b',
  }[corner];
  return (
    <span
      aria-hidden
      className={`pointer-events-none absolute h-3 w-3 border-signal/60 ${pos}`}
    />
  );
}
