import { Link } from 'react-router-dom';
import { Section, SectionLead, Reveal } from './Reveal';

/**
 * IMPACT — honest simulated-scenario outcomes, stated as engineering results
 * with method notes, not marketing superlatives.
 * TEAM — The team behind SakshamAI (ET AI Hackathon 2026).
 * CLOSE — the final CTA on an amber horizon.
 */

export function ImpactSection() {
  return (
    <Section id="impact" className="border-t border-rule bg-abyss py-24 md:py-32">
      <SectionLead index="05 · Measured in simulation" title="What changes when the picture is one.">
        <p>
          Benchmarked on replayed historical scenarios inside the simulator — 2019-pattern
          tanker incidents, 2021-pattern canal blockage, 2024-pattern Red Sea diversions.
          Simulated results, method noted, no real-world claims.
        </p>
      </SectionLead>

      <Reveal>
        <div className="grid gap-px overflow-hidden rounded-sm border border-rule bg-rule md:grid-cols-3">
          <Outcome
            figure="47 days → hours"
            what="Detection-to-advisory cycle"
            how="Replayed 2019-pattern corridor incident; committee baseline vs agent-mesh advisory latency."
          />
          <Outcome
            figure="9.4 days"
            what="Reroute lead-time recovered"
            how="Cape diversion issued at hazard re-score instead of at port-refusal confirmation."
          />
          <Outcome
            figure="4 corridors"
            what="Watched continuously, one picture"
            how="Hormuz, Bab-el-Mandeb, Malacca and the Arabian Sea approach scored against every refinery's slate."
          />
        </div>
      </Reveal>
      <p className="mt-4 font-mono text-[10px] uppercase tracking-ribbon text-haze">
        All figures simulated · methodology in the platform's report library
      </p>
    </Section>
  );
}

function Outcome({ figure, what, how }: { figure: string; what: string; how: string }) {
  return (
    <div className="bg-hull p-6">
      <p className="display-expanded font-mono text-3xl leading-tight text-beacon md:text-4xl">{figure}</p>
      <p className="mt-2 font-display text-sm font-bold uppercase tracking-wide text-ink">{what}</p>
      <p className="mt-3 border-t border-rule/60 pt-3 text-2xs leading-relaxed text-haze">{how}</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */

export interface TeamMember {
  initial: string;
  name: string;
  role: string;
  summary: string;
}

const TEAM_MEMBERS: TeamMember[] = [
  {
    initial: 'S',
    name: 'SANDEEP SOLANKI',
    role: 'Frontend Engineer',
    summary: 'Built the interactive frontend, dashboards, and visualization experience.',
  },
  {
    initial: 'T',
    name: 'TIRTH BAROT',
    role: 'Backend Engineer',
    summary: 'Developed the backend architecture, APIs, and data infrastructure.',
  },
  {
    initial: 'O',
    name: 'OM RATANDHAYARA',
    role: 'AI Engineer',
    summary: 'Integrated AI capabilities, risk analysis, and intelligent recommendations.',
  },
  {
    initial: 'V',
    name: 'VAISHNAVI THAKUR',
    role: 'UI/UX Designer & QA',
    summary: 'Designed the user experience and ensured quality through testing and validation.',
  },
];

export function TeamSection() {
  return (
    <Section id="team" className="border-t border-rule bg-hull/40 py-24 md:py-28">
      <SectionLead index="06 · The team" title="THE TEAM BEHIND SAKSHAMAI">
        <p>
          SakshamAI was developed by a team of four engineering students for the ET AI Hackathon 2026, building an end-to-end platform for maritime risk monitoring and crude oil procurement intelligence.
        </p>
      </SectionLead>
      <Reveal>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {TEAM_MEMBERS.map((m) => (
            <div
              key={m.name}
              className="flex flex-col justify-between rounded-sm border border-rule bg-hull p-6 transition-colors duration-200 hover:border-beacon/40 hover:bg-hull/80"
            >
              <div>
                <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-sm border border-rule bg-abyss/40">
                  <span className="font-display text-xl font-bold uppercase text-beacon">{m.initial}</span>
                </div>
                <p className="font-display text-base font-bold uppercase tracking-wide text-ink">{m.name}</p>
                <p className="mt-1 font-mono text-[10px] uppercase tracking-ribbon text-beacon">{m.role}</p>
                <p className="mt-3 border-t border-rule/60 pt-3 text-2xs leading-relaxed text-haze">
                  &ldquo;{m.summary}&rdquo;
                </p>
              </div>
            </div>
          ))}
        </div>
      </Reveal>
    </Section>
  );
}

/* ------------------------------------------------------------------ */

export function ClosingCta() {
  return (
    <section className="relative overflow-hidden border-t border-rule bg-abyss">
      {/* Amber horizon — the sodium glow rising from the fold */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 bottom-0 h-72"
        style={{
          background:
            'radial-gradient(120% 100% at 50% 115%, rgb(var(--c-beacon) / 0.28), rgb(var(--c-beacon) / 0.07) 45%, transparent 72%)',
        }}
      />
      <div className="relative mx-auto flex max-w-4xl flex-col items-center px-6 py-28 text-center md:py-36">
        <p className="mb-4 font-mono text-2xs uppercase tracking-ribbon text-haze">
          The watch is already running
        </p>
        <h2
          className="font-display font-black uppercase leading-[0.98] text-ink"
          style={{ fontSize: 'clamp(2.25rem, 5.5vw, 4.5rem)', letterSpacing: '-0.02em', textWrap: 'balance' }}
        >
          See the whole board.
          <br />
          <span className="text-beacon">Then decide.</span>
        </h2>
        <Link
          to="/login"
          className="group mt-10 inline-flex items-center gap-3 rounded-sm bg-beacon px-8 py-4 font-display text-base font-bold uppercase tracking-wider text-abyss shadow-glow transition-all duration-200 ease-out-quint hover:bg-beacon-hi active:scale-[0.98]"
        >
          Enter Command
          <span aria-hidden className="transition-transform duration-200 ease-out-quint group-hover:translate-x-1">→</span>
        </Link>
        <p className="mt-6 font-mono text-[10px] uppercase tracking-ribbon text-haze">
          Demo mode · no credentials required · simulated data
        </p>
      </div>

      {/* Footer — mast-headed, minimal */}
      <footer className="relative border-t border-rule px-6 py-8 md:px-12">
        <div className="mx-auto flex max-w-6xl flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <span className="flex items-baseline gap-1.5">
            <span lang="hi" className="font-deva text-xl leading-none text-ink">सक्षम</span>
            <span className="font-display text-base font-bold uppercase leading-none text-beacon">AI</span>
          </span>
          <p className="font-mono text-[10px] uppercase tracking-ribbon text-haze">
            National energy security command · ET AI Hackathon 2026 · All data simulated
          </p>
          <nav className="flex gap-6 font-mono text-[10px] uppercase tracking-wider text-haze" aria-label="Footer">
            <a href="#signal" className="transition-colors duration-200 hover:text-ink">Intelligence</a>
            <a href="#architecture" className="transition-colors duration-200 hover:text-ink">Architecture</a>
            <Link to="/login" className="transition-colors duration-200 hover:text-ink">Sign in</Link>
          </nav>
        </div>
      </footer>
    </section>
  );
}
