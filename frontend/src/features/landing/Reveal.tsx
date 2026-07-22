import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useReducedMotion } from '@/lib/useReducedMotion';

/**
 * Single scroll-entry reveal — the ONE motion allowed per landing section.
 * Content is visible by default (never gated on JS/observer firing); when
 * motion is allowed and the element enters the viewport, it plays one gentle
 * fade-up. Reduced motion: static, full opacity, no observer.
 */
export function Reveal({ children, className, delay = 0 }: { children: ReactNode; className?: string; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [armed, setArmed] = useState(false); // JS alive → allowed to hide pre-entry
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (reduced || typeof IntersectionObserver === 'undefined') return;
    const el = ref.current;
    if (!el) return;
    // Already on screen at mount (e.g. hero-adjacent) — skip the hide entirely.
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight * 0.9) return;
    setArmed(true);
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: 0.15 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced]);

  const hidden = armed && !shown;
  return (
    <div
      ref={ref}
      className={className}
      style={{
        opacity: hidden ? 0 : 1,
        transform: hidden ? 'translateY(24px)' : 'none',
        transition: `opacity 0.7s cubic-bezier(0.22,1,0.36,1) ${delay}ms, transform 0.7s cubic-bezier(0.22,1,0.36,1) ${delay}ms`,
      }}
    >
      {children}
    </div>
  );
}

/** Section shell — consistent rhythm, generous but deliberate spacing. */
export function Section({
  id,
  children,
  className = '',
  bleed = false,
}: {
  id?: string;
  children: ReactNode;
  className?: string;
  bleed?: boolean;
}) {
  return (
    <section id={id} className={`relative ${bleed ? '' : 'px-6 md:px-12 lg:px-20'} ${className}`}>
      <div className={bleed ? '' : 'mx-auto max-w-6xl'}>{children}</div>
    </section>
  );
}

/** Section lead — index stamp + display heading. Used once per section. */
export function SectionLead({
  index,
  title,
  children,
}: {
  index: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-12 max-w-2xl">
      <p className="mb-3 font-mono text-2xs uppercase tracking-ribbon text-haze">
        {index}
      </p>
      <h2
        className="font-display font-bold uppercase leading-[1.02] text-ink"
        style={{ fontSize: 'clamp(1.75rem, 3.6vw, 2.75rem)', letterSpacing: '-0.015em', textWrap: 'balance' }}
      >
        {title}
      </h2>
      {children && <div className="mt-5 text-base leading-relaxed text-haze">{children}</div>}
    </div>
  );
}
