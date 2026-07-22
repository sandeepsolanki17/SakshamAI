import { Link } from 'react-router-dom';
import heroGlobe from '@/assets/hero-globe.png';
import { useVessels } from '@/hooks/queries';

/**
 * HERO — "The Watch".
 * A still production render of the operational globe fills the hero
 * (object-fit: cover, centered — crops, never stretches), under a single
 * dark readability gradient. Clean hero background without floating HUD cards.
 */
export function HeroWatch() {
  const vessels = useVessels();
  const vesselCount = vessels.data?.length ?? 0;

  return (
    <section className="relative flex min-h-[100dvh] flex-col overflow-hidden bg-abyss text-ink">
      {/* ---------- Layer 0: hero image + one readability gradient ---------- */}
      <div className="absolute inset-0" aria-hidden>
        <img
          src={heroGlobe}
          alt=""
          draggable={false}
          loading="eager"
          fetchPriority="high"
          className="absolute inset-0 h-full w-full select-none object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-abyss via-abyss/55 to-transparent md:via-abyss/35" />
        <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-abyss to-transparent" />
      </div>

      {/* ---------- Layer 2: consequence-first claim ---------- */}
      <div className="relative z-10 flex flex-1 items-center px-6 pb-10 pt-28 md:px-12 md:pt-32">
        <div className="max-w-2xl">
          <p className="mb-5 flex items-center gap-2 font-mono text-2xs uppercase tracking-ribbon text-beacon">
            <span className="inline-block h-1.5 w-1.5 animate-pulse rounded-full bg-beacon" aria-hidden />
            Live watch · {vesselCount || '—'} tankers on the India approach
          </p>
          <h1
            className="font-display font-black uppercase leading-[0.95] text-ink"
            style={{ fontSize: 'clamp(2.25rem, 6.4vw, 5.5rem)', letterSpacing: '-0.02em', textWrap: 'balance' }}
          >
            India&apos;s energy
            <br />
            hangs on four
            <br />
            <span className="text-beacon">narrow straits.</span>
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-haze md:text-lg">
            Most of the crude this country runs on sails through chokepoints it does not
            control. When one tightens, the clock starts. SakshamAI fuses geopolitical,
            maritime, price and refinery intelligence into one live picture — so the
            decision happens in minutes, not days.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4">
            <Link
              to="/login"
              className="group inline-flex items-center gap-3 rounded-sm bg-beacon px-6 py-3.5 font-display text-sm font-bold uppercase tracking-wider text-abyss shadow-glow transition-all duration-200 ease-out-quint hover:bg-beacon-hi active:scale-[0.98]"
            >
              Launch the live demo
              <span aria-hidden className="transition-transform duration-200 ease-out-quint group-hover:translate-x-1">→</span>
            </Link>
            <a
              href="#signal"
              className="font-mono text-2xs uppercase tracking-wider text-haze underline-offset-4 transition-colors duration-200 hover:text-ink hover:underline"
            >
              Watch it think ↓
            </a>
          </div>
        </div>
      </div>

      {/* ---------- Layer 3: disclosure ---------- */}
      <footer className="relative z-10 flex items-center justify-between border-t border-rule/60 px-6 py-3 md:px-12">
        <p className="font-mono text-[10px] uppercase tracking-ribbon text-haze">
          Simulation — all figures modelled, no operational data
        </p>
        <p className="hidden font-mono text-[10px] uppercase tracking-ribbon text-haze md:block">
          ET AI Hackathon 2026
        </p>
      </footer>
    </section>
  );
}
