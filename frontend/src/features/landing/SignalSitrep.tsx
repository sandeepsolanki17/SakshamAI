import { useEffect, useMemo, useState } from 'react';
import { Section, SectionLead } from './Reveal';
import { useReducedMotion } from '@/lib/useReducedMotion';

/**
 * SIGNAL — the compressed sitrep. Four beats, ~3.5s end-to-end, playing once
 * on scroll entry: detect → fuse → recommend → human decides. The hazard
 * numeral does the emotional work. "Full sequence" expands the complete log
 * for judges who want depth. Reduced motion / no JS: completed state.
 */

interface Beat {
  t: string;
  who: string;
  line: string;
  tone: 'alert' | 'agent' | 'ok';
  score: number;
}

const CORE: Beat[] = [
  { t: '02:14:07', who: 'DETECT', line: '4 VLCCs go dark near Hormuz. Escalation chatter corroborated.', tone: 'alert', score: 62 },
  { t: '02:14:12', who: 'FUSE', line: 'Corridor re-scored 88 → 62. Jamnagar slate exposure: 11 days.', tone: 'agent', score: 62 },
  { t: '02:14:18', who: 'RECOMMEND', line: 'Divert 2 laden VLCCs via Cape · draw SPR 4% · lock freight now.', tone: 'ok', score: 66 },
  { t: '02:14:21', who: 'COMMAND', line: 'Advisory on the National Command desk. A human decides.', tone: 'ok', score: 71 },
];

const FULL: Beat[] = [
  { t: '02:14:07', who: 'MARITIME', line: 'AIS gap — 4 VLCCs dark near Strait of Hormuz.', tone: 'alert', score: 81 },
  { t: '02:14:09', who: 'GEO-INTEL', line: 'Escalation chatter corroborated across 3 independent feeds.', tone: 'alert', score: 74 },
  { t: '02:14:11', who: 'PRICE', line: 'Brent futures gap +4.1% — freight re-pricing within minutes.', tone: 'alert', score: 62 },
  { t: '02:14:12', who: 'FUSION', line: 'Composite hazard re-scored: 88 → 62 · SIGNIFICANT DISRUPTION.', tone: 'agent', score: 62 },
  { t: '02:14:15', who: 'REFINERY', line: 'Jamnagar crude-slate exposure: 11 days of Murban-equivalent.', tone: 'agent', score: 58 },
  { t: '02:14:18', who: 'LOGISTICS', line: 'Cape reroute adds 9.4 days — 2 charters available now.', tone: 'agent', score: 58 },
  { t: '02:14:21', who: 'COMMAND', line: 'Advisory issued: divert 2 VLCCs, draw SPR 4%, lock freight.', tone: 'ok', score: 66 },
  { t: '02:14:22', who: 'COMMAND', line: 'On the National Command desk. A human decides.', tone: 'ok', score: 71 },
];

const BEAT_MS = 850;

export function SignalSitrep() {
  const reduced = useReducedMotion();
  const [started, setStarted] = useState(false);
  const [step, setStep] = useState(reduced ? CORE.length : 0);
  const [expanded, setExpanded] = useState(false);

  // Play once when the section scrolls into view.
  useEffect(() => {
    if (reduced) {
      setStep(CORE.length);
      return;
    }
    const el = document.getElementById('signal');
    if (!el || typeof IntersectionObserver === 'undefined') {
      setStarted(true);
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setStarted(true);
          io.disconnect();
        }
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced]);

  useEffect(() => {
    if (!started || reduced || step >= CORE.length) return;
    const t = setTimeout(() => setStep((s) => s + 1), step === 0 ? 400 : BEAT_MS);
    return () => clearTimeout(t);
  }, [started, step, reduced]);

  const done = step >= CORE.length;
  const score = step === 0 ? 88 : CORE[Math.min(step, CORE.length) - 1].score;
  const scoreColor = useMemo(() => {
    if (score >= 85) return 'rgb(var(--c-tier-optimal))';
    if (score >= 65) return 'rgb(var(--c-tier-friction))';
    if (score >= 40) return 'rgb(var(--c-tier-disruption))';
    return 'rgb(var(--c-tier-crisis))';
  }, [score]);

  const beats = expanded ? FULL : CORE.slice(0, step);

  return (
    <Section id="signal" className="border-t border-rule bg-abyss py-24 md:py-32">
      <SectionLead index="01 · Live intelligence" title="It detects. It reasons. It recommends.">
        <p>
          A chokepoint event doesn&apos;t announce itself. It surfaces as a dark AIS track, a
          price gap, a slate exposure — in four different rooms. SakshamAI&apos;s agent mesh
          reads them as one event and answers with a decision-ready advisory in seconds.
        </p>
      </SectionLead>

      <div className="grid gap-px overflow-hidden rounded-sm border border-rule bg-rule lg:grid-cols-12">
        {/* Hazard readout */}
        <div className="flex flex-col justify-between bg-hull p-6 lg:col-span-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-ribbon text-haze">
              Hormuz corridor · composite hazard
            </p>
            <p
              className="display-expanded mt-3 font-mono leading-none transition-colors duration-300"
              style={{ fontSize: 'clamp(4rem, 8vw, 6.5rem)', color: scoreColor }}
              aria-live="off"
            >
              {score}
            </p>
            <p className="mt-2 font-display text-sm font-bold uppercase tracking-wider" style={{ color: scoreColor }}>
              {score >= 85 ? 'Optimal' : score >= 65 ? 'Early friction' : 'Significant disruption'}
            </p>
          </div>
          <p className="mt-6 font-mono text-[10px] uppercase tracking-ribbon text-haze" aria-live="polite">
            {done ? '✓ Advisory issued · detection to decision in 15s' : 'Agent mesh reasoning…'}
          </p>
        </div>

        {/* Feed */}
        <div className="flex flex-col bg-abyss lg:col-span-8">
          <div className="flex min-h-[15rem] flex-1 flex-col justify-end gap-2 p-6" role="log" aria-label="Simulated corridor event sequence">
            {beats.map((b, i) => (
              <p
                key={`${expanded ? 'f' : 'c'}-${i}`}
                className="font-mono text-2xs leading-relaxed md:text-xs"
                style={
                  !expanded && !reduced && i === beats.length - 1
                    ? { animation: 'sitrep-in 0.35s cubic-bezier(0.22,1,0.36,1)' }
                    : undefined
                }
              >
                <span className="text-haze">{b.t}</span>{' '}
                <span
                  className={`font-bold ${
                    b.tone === 'alert' ? 'text-tier-disruption' : b.tone === 'ok' ? 'text-tier-optimal' : 'text-beacon'
                  }`}
                >
                  [{b.who}]
                </span>{' '}
                <span className="text-ink/90">{b.line}</span>
              </p>
            ))}
            {!done && !expanded && (
              <p className="font-mono text-2xs text-haze" aria-hidden>
                <span className="animate-pulse">▍</span>
              </p>
            )}
          </div>
          <div className="flex items-center justify-between border-t border-rule/70 px-6 py-2.5">
            <p className="font-mono text-[10px] uppercase tracking-ribbon text-haze">
              Simulated event · timings representative
            </p>
            {done && (
              <button
                type="button"
                onClick={() => setExpanded((e) => !e)}
                className="font-mono text-[10px] uppercase tracking-wider text-beacon transition-colors duration-200 hover:text-beacon-hi"
                aria-expanded={expanded}
              >
                {expanded ? '▴ Condensed view' : '▸ Full agent sequence'}
              </button>
            )}
          </div>
        </div>
      </div>
      <style>{`@keyframes sitrep-in { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }`}</style>
    </Section>
  );
}
