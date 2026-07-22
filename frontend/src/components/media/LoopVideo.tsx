import { useCallback, useEffect, useRef, useState } from 'react';
import { useReducedMotion } from '@/lib/useReducedMotion';

/**
 * LoopVideo — a living background, not a media player.
 *
 * Seamless looping via dual-buffer crossfade: two <video> elements share the
 * source; shortly before the active one ends, the standby starts from 0 and
 * the pair opacity-swaps (450ms), so the restart is invisible. Native `loop`
 * stays on both as a degraded-mode backstop (e.g. hidden tab where rAF is
 * throttled) — worst case the browser wraps natively instead of freezing.
 *
 * - No controls, no PiP, muted, playsInline, pointer-events: none.
 * - Fades in on first decoded frame (no poster flicker, no black flash —
 *   the container background shows until then).
 * - IntersectionObserver pauses playback off-screen, resumes on entry.
 * - `eager` preloads immediately (hero); otherwise loading starts when the
 *   element approaches the viewport (600px margin).
 * - prefers-reduced-motion: renders a single video frozen on its first frame.
 */
export function LoopVideo({
  src,
  className = '',
  style,
  label,
  eager = false,
}: {
  src: string;
  className?: string;
  style?: React.CSSProperties;
  /** Accessible description; omit for purely decorative use. */
  label?: string;
  eager?: boolean;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const vidA = useRef<HTMLVideoElement>(null);
  const vidB = useRef<HTMLVideoElement>(null);
  const frontRef = useRef<0 | 1>(0);
  const reduced = useReducedMotion();
  const [front, setFront] = useState<0 | 1>(0);
  const [ready, setReady] = useState(false);
  const [awake, setAwake] = useState(eager);

  const CROSS = 0.45; // seconds of crossfade before the end of the clip

  // Lazy wake — don't even attach the source until the section approaches.
  useEffect(() => {
    if (awake) return;
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setAwake(true);
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setAwake(true);
          io.disconnect();
        }
      },
      { rootMargin: '600px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [awake]);

  // Viewport gate — pause off-screen, resume immediately on entry.
  useEffect(() => {
    if (reduced || !awake) return;
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([e]) => {
        const cur = (frontRef.current === 0 ? vidA : vidB).current;
        if (!cur) return;
        if (e.isIntersecting) void cur.play().catch(() => {});
        else cur.pause();
      },
      { threshold: 0.05 },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [reduced, awake]);

  // Seamless loop — swap to the standby buffer just before the end.
  useEffect(() => {
    if (reduced || !awake) return;
    let raf = 0;
    let swapping = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = () => {
      const cur = (frontRef.current === 0 ? vidA : vidB).current;
      const nxt = (frontRef.current === 0 ? vidB : vidA).current;
      if (
        cur &&
        nxt &&
        !swapping &&
        cur.duration > 0 &&
        !cur.paused &&
        cur.currentTime > cur.duration - CROSS
      ) {
        swapping = true;
        nxt.currentTime = 0;
        void nxt.play().catch(() => {});
        frontRef.current = frontRef.current === 0 ? 1 : 0;
        setFront(frontRef.current);
        timer = setTimeout(() => {
          cur.pause();
          swapping = false;
        }, CROSS * 1000 + 120);
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      if (timer) clearTimeout(timer);
    };
  }, [reduced, awake]);

  const onFirstFrame = useCallback(() => setReady(true), []);

  const videoBase: React.VideoHTMLAttributes<HTMLVideoElement> = {
    src,
    muted: true,
    playsInline: true,
    loop: true, // backstop only; the crossfade swap normally pre-empts it
    preload: 'auto',
    disablePictureInPicture: true,
    controls: false,
    tabIndex: -1,
  };

  return (
    <div
      ref={containerRef}
      className={`pointer-events-none relative overflow-hidden ${className}`}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      style={{
        ...style,
        opacity: ready ? 1 : 0,
        transition: 'opacity 0.7s cubic-bezier(0.22,1,0.36,1)',
      }}
    >
      {awake && reduced && (
        // Reduced motion: one buffer, frozen on its first decoded frame.
        <video
          ref={vidA}
          {...videoBase}
          autoPlay={false}
          onLoadedData={onFirstFrame}
          className="absolute inset-0 h-full w-full object-cover"
        />
      )}
      {awake && !reduced && (
        <>
          <video
            ref={vidA}
            {...videoBase}
            autoPlay
            onLoadedData={onFirstFrame}
            className="absolute inset-0 h-full w-full object-cover"
            style={{ opacity: front === 0 ? 1 : 0, transition: `opacity ${CROSS}s linear` }}
          />
          <video
            ref={vidB}
            {...videoBase}
            autoPlay={false}
            className="absolute inset-0 h-full w-full object-cover"
            style={{ opacity: front === 1 ? 1 : 0, transition: `opacity ${CROSS}s linear` }}
          />
        </>
      )}
    </div>
  );
}
