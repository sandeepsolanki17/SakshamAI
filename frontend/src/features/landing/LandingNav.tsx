import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

const LINKS = [
  ['#signal', 'Intelligence'],
  ['#platform', 'Platform'],
  ['#network', 'Network'],
  ['#architecture', 'Architecture'],
  ['#impact', 'Impact'],
  ['#team', 'Team'],
] as const;

/**
 * LANDING NAV — the single top masthead used across the landing page.
 * Fixed, transparent over the hero; gains a hairline + blur once the user
 * scrolls past the fold. Ships a proper mobile disclosure menu.
 */
export function LandingNav() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close the mobile menu on any navigation (anchor click updates the hash).
  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    window.addEventListener('hashchange', close);
    return () => window.removeEventListener('hashchange', close);
  }, [open]);

  return (
    <div
      className={`fixed inset-x-0 top-0 z-40 transition-colors duration-300 ${
        scrolled || open
          ? 'border-b border-rule/70 bg-abyss/85 backdrop-blur-md supports-[backdrop-filter]:bg-abyss/70'
          : 'border-b border-transparent bg-transparent'
      }`}
    >
      <header className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4 md:px-12">
        <a href="#top" className="flex items-baseline gap-1.5" aria-label="SakshamAI — back to top">
          <span lang="hi" className="font-deva text-2xl leading-none text-ink">सक्षम</span>
          <span className="font-display text-lg font-bold uppercase leading-none text-beacon">AI</span>
        </a>

        <nav
          className="hidden items-center gap-7 font-mono text-2xs uppercase tracking-wider text-haze lg:flex"
          aria-label="Page sections"
        >
          {LINKS.map(([href, label]) => (
            <a
              key={href}
              href={href}
              className="rounded-sm transition-colors duration-200 hover:text-ink focus-visible:text-ink"
            >
              {label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            to="/login"
            className="hidden rounded-sm border border-rule-hi px-4 py-2 font-mono text-2xs uppercase tracking-wider text-ink transition-colors duration-200 ease-out-quint hover:border-beacon hover:text-beacon md:inline-flex"
          >
            Sign in
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="landing-nav-panel"
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-sm border border-rule-hi text-ink transition-colors duration-200 hover:border-beacon hover:text-beacon lg:hidden"
          >
            <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden focusable="false">
              {open ? (
                <>
                  <line x1="3" y1="3" x2="13" y2="13" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                  <line x1="13" y1="3" x2="3" y2="13" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                </>
              ) : (
                <>
                  <line x1="2.5" y1="4.5" x2="13.5" y2="4.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                  <line x1="2.5" y1="8" x2="13.5" y2="8" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                  <line x1="2.5" y1="11.5" x2="13.5" y2="11.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
                </>
              )}
            </svg>
          </button>
        </div>
      </header>

      {/* Mobile disclosure panel */}
      <div
        id="landing-nav-panel"
        className={`overflow-hidden border-t border-rule/70 bg-abyss/95 backdrop-blur-md transition-[max-height,opacity] duration-300 ease-out-quint lg:hidden ${
          open ? 'max-h-[520px] opacity-100' : 'pointer-events-none max-h-0 opacity-0'
        }`}
      >
        <nav className="flex flex-col gap-1 px-6 py-4" aria-label="Mobile page sections">
          {LINKS.map(([href, label]) => (
            <a
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className="rounded-sm px-2 py-2.5 font-mono text-xs uppercase tracking-wider text-haze transition-colors duration-200 hover:bg-hull/70 hover:text-ink"
            >
              {label}
            </a>
          ))}
          <Link
            to="/login"
            onClick={() => setOpen(false)}
            className="mt-3 inline-flex items-center justify-center rounded-sm bg-beacon px-4 py-3 font-display text-xs font-bold uppercase tracking-wider text-abyss shadow-glow"
          >
            Sign in →
          </Link>
        </nav>
      </div>
    </div>
  );
}
