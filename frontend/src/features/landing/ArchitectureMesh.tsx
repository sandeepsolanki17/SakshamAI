import { Section, SectionLead, Reveal } from './Reveal';

/**
 * ARCHITECTURE — the agent mesh as a signal chain, not a buzzword grid.
 * Read left→right like a process diagram: sources → sensing agents → fusion →
 * decision agents → command surfaces. Rendered as a documented flow with the
 * same plate language as the network sheet.
 */

const SENSING = [
  { id: 'A-01', name: 'Geo-Intel Agent', reads: 'Conflict feeds, sanctions, chokepoint posture' },
  { id: 'A-02', name: 'Maritime Agent', reads: 'AIS tracks, dark-vessel gaps, port congestion' },
  { id: 'A-03', name: 'Price Agent', reads: 'Brent/WTI/Dubai spreads, freight, insurance' },
  { id: 'A-04', name: 'Refinery Agent', reads: 'Crude slates, unit availability, feedstock cover' },
];

const DECIDING = [
  { id: 'A-06', name: 'Logistics Agent', does: 'Reroutes, charter windows, corridor lead-times' },
  { id: 'A-07', name: 'Policy Agent', does: 'SPR posture, allocation options, advisories' },
];

export function ArchitectureMesh() {
  return (
    <Section id="architecture" className="border-t border-rule bg-hull/40 py-24 md:py-32">
      <SectionLead index="04 · Architecture" title="Six agents. One fused picture.">
        <p>
          A CrewAI multi-agent mesh: four sensing agents read the world, a fusion layer scores
          every corridor against every refinery&apos;s exposure, and two decision agents turn
          the score into options. Humans hold the last word — every advisory lands on a desk,
          not an actuator.
        </p>
      </SectionLead>

      <Reveal>
        <div className="overflow-x-auto">
          <div className="grid min-w-[52rem] grid-cols-[1fr_auto_1fr_auto_1fr] gap-px rounded-sm border border-rule bg-rule">
            {/* Column 1 — sensing agents */}
            <div className="flex flex-col gap-px bg-rule">
              <ColHead label="Sense" sub="continuous intake" />
              {SENSING.map((a) => (
                <div key={a.id} className="flex-1 bg-abyss px-4 py-3">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-beacon">{a.id}</p>
                  <p className="mt-0.5 font-display text-sm font-bold uppercase tracking-wide text-ink">{a.name}</p>
                  <p className="mt-1 text-2xs leading-relaxed text-haze">{a.reads}</p>
                </div>
              ))}
            </div>

            <FlowJoint count={4} />

            {/* Column 2 — fusion */}
            <div className="flex flex-col gap-px bg-rule">
              <ColHead label="Fuse" sub="score & correlate" />
              <div className="flex flex-1 flex-col justify-center bg-abyss px-4 py-6">
                <p className="font-mono text-[10px] uppercase tracking-wider text-beacon">A-05</p>
                <p className="mt-0.5 font-display text-base font-bold uppercase tracking-wide text-ink">Fusion Agent</p>
                <p className="mt-2 text-2xs leading-relaxed text-haze">
                  Correlates all four streams into a 0–100 composite hazard per corridor, weighted
                  by each refinery&apos;s crude-slate exposure. Re-scores in seconds when any
                  stream moves.
                </p>
                <div className="mt-3 border-t border-rule/60 pt-2">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-haze">
                    Output — corridor hazard · tier · confidence
                  </p>
                </div>
              </div>
            </div>

            <FlowJoint count={2} />

            {/* Column 3 — decision + surfaces */}
            <div className="flex flex-col gap-px bg-rule">
              <ColHead label="Decide" sub="options for humans" />
              {DECIDING.map((a) => (
                <div key={a.id} className="flex-1 bg-abyss px-4 py-3">
                  <p className="font-mono text-[10px] uppercase tracking-wider text-beacon">{a.id}</p>
                  <p className="mt-0.5 font-display text-sm font-bold uppercase tracking-wide text-ink">{a.name}</p>
                  <p className="mt-1 text-2xs leading-relaxed text-haze">{a.does}</p>
                </div>
              ))}
              <div className="bg-hull px-4 py-3">
                <p className="font-mono text-[10px] uppercase tracking-ribbon text-haze">Delivered to</p>
                <p className="mt-1 text-2xs leading-relaxed text-ink">
                  Five role-gated portals · live alert bus · PDF certificates
                </p>
              </div>
            </div>
          </div>
        </div>
      </Reveal>

      {/* System facts — plain statements, no icon cards */}
      <Reveal delay={80}>
        <dl className="mt-12 grid gap-x-10 gap-y-6 md:grid-cols-3">
          {[
            ['Role-gated access', 'RBAC across five portals — an operator, an analyst and a secretary see different layers of the same truth.'],
            ['Live alert bus', 'Tier changes, deviations and degraded feeds stream to every portal with acknowledge / resolve workflow.'],
            ['Honest by design', 'Every figure in this prototype is simulated and labelled so. The data seam is one file away from a live backend.'],
          ].map(([t, d]) => (
            <div key={t} className="border-t-2 border-rule-hi pt-3">
              <dt className="font-display text-sm font-bold uppercase tracking-wide text-ink">{t}</dt>
              <dd className="mt-2 text-sm leading-relaxed text-haze">{d}</dd>
            </div>
          ))}
        </dl>
      </Reveal>
    </Section>
  );
}

function ColHead({ label, sub }: { label: string; sub: string }) {
  return (
    <div className="bg-hull px-4 py-2.5">
      <p className="font-display text-sm font-bold uppercase tracking-wider text-ink">{label}</p>
      <p className="font-mono text-[10px] uppercase tracking-ribbon text-haze">{sub}</p>
    </div>
  );
}

/** Vertical rail of flow arrows between mesh columns. */
function FlowJoint({ count }: { count: number }) {
  return (
    <div className="flex flex-col items-center justify-center gap-6 bg-abyss px-2" aria-hidden>
      {Array.from({ length: count }).map((_, i) => (
        <span key={i} className="font-mono text-xs text-rule-hi">
          ─▶
        </span>
      ))}
    </div>
  );
}
