import { Link } from 'react-router-dom';
import { Section, SectionLead, Reveal } from './Reveal';
import { RiskGaugePanel } from '@/features/operator/RiskGaugePanel';
import { LiveShipmentStatus } from '@/features/operator/controlroom/LiveShipmentStatus';
import { CorridorHeatmapMini } from '@/features/advisor/CorridorHeatmapMini';

/**
 * PLATFORM — the live product, not a screenshot. Three real panels from the
 * command center render here against the same feed the app runs on;
 * numbers move because the simulator is moving them. Framed as an instrument
 * bay with an honest "this is the actual software" claim and a route in.
 */
export function PlatformPreview() {
  return (
    <Section id="platform" className="border-t border-rule bg-hull/40 py-24 md:py-32">
      <SectionLead index="02 · The platform" title="It's running right now.">
        <p>
          The panels below are the real command center — same components, same live simulation
          feed. Five role-gated portals (operations, refinery, logistics, policy, executive)
          share this one picture, each seeing the layer they need to act on.
        </p>
      </SectionLead>

      <Reveal>
        <div className="relative">
          {/* Instrument bay — three live panels on a hairline grid */}
          <div className="grid gap-px overflow-hidden rounded-sm border border-rule bg-rule md:grid-cols-2 xl:grid-cols-3">
            <div className="bg-abyss p-4">
              <RiskGaugePanel routeId="route-basra-jamnagar" />
            </div>
            <div className="bg-abyss p-4">
              <CorridorHeatmapMini />
            </div>
            <div className="bg-abyss p-4 md:col-span-2 xl:col-span-1">
              <LiveShipmentStatus />
            </div>
          </div>
          {/* Bay caption rail */}
          <div className="mt-px flex flex-wrap items-center justify-between gap-3 rounded-b-sm border border-t-0 border-rule bg-hull px-4 py-3">
            <p className="font-mono text-[10px] uppercase tracking-ribbon text-haze">
              Live embed · same feed as the demo · simulated data
            </p>
            <Link
              to="/login"
              className="group inline-flex items-center gap-2 font-mono text-2xs uppercase tracking-wider text-beacon transition-colors duration-200 hover:text-beacon-hi"
            >
              Open the full command center
              <span aria-hidden className="transition-transform duration-200 ease-out-quint group-hover:translate-x-1">→</span>
            </Link>
          </div>
        </div>
      </Reveal>

      {/* Role portals — one line each, no icon-card grid */}
      <Reveal delay={80}>
        <div className="mt-14 grid gap-px overflow-hidden rounded-sm border border-rule bg-rule sm:grid-cols-2 lg:grid-cols-5">
          {[
            ['Operations', 'Hazard gauge, live shipments, network map'],
            ['Refinery', 'Crude-slate compatibility & feedstock risk'],
            ['Logistics', 'Reroutes, charters, corridor lead-times'],
            ['Policy', 'SPR posture, corridor matrix, certificates'],
            ['Executive', 'Price exposure & national KPI brief'],
          ].map(([name, desc]) => (
            <div key={name} className="bg-hull px-4 py-4">
              <p className="font-display text-sm font-bold uppercase tracking-wide text-ink">{name}</p>
              <p className="mt-1.5 text-2xs leading-relaxed text-haze">{desc}</p>
            </div>
          ))}
        </div>
      </Reveal>
    </Section>
  );
}
