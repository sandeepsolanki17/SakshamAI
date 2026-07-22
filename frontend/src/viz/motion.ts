import { useEffect, useRef } from 'react';
import { useReducedMotion } from '@/lib/useReducedMotion';

/**
 * viz/motion — the ONE animation clock shared by every visualization surface.
 * Consumers subscribe with a callback receiving elapsed seconds; the clock:
 *  - runs a single rAF loop for however many surfaces are mounted,
 *  - pauses when the tab is hidden,
 *  - never ticks under reduced motion (subscribers render their static frame),
 *  - stops entirely when the last subscriber unsubscribes.
 * Named channel cadences live here so every surface breathes at the same rate.
 */

type Tick = (elapsedSec: number) => void;

const subs = new Set<Tick>();
let raf = 0;
let start = 0;
let running = false;

function loop(now: number) {
  const t = (now - start) / 1000;
  subs.forEach((fn) => fn(t));
  raf = requestAnimationFrame(loop);
}

function ensureRunning() {
  if (running || subs.size === 0 || typeof window === 'undefined') return;
  running = true;
  start = performance.now();
  raf = requestAnimationFrame(loop);
}

function stopIfIdle() {
  if (subs.size === 0 && running) {
    cancelAnimationFrame(raf);
    running = false;
  }
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (running) {
        cancelAnimationFrame(raf);
        running = false;
      }
    } else {
      ensureRunning();
    }
  });
}

/**
 * Subscribe to the shared clock. `onTick` runs every frame with elapsed
 * seconds — write to refs/DOM attributes inside it, never React state.
 * No-ops under reduced motion.
 */
export function useVizClock(onTick: Tick, active = true) {
  const reduced = useReducedMotion();
  const cb = useRef(onTick);
  cb.current = onTick;

  useEffect(() => {
    if (reduced || !active) return;
    const fn: Tick = (t) => cb.current(t);
    subs.add(fn);
    ensureRunning();
    return () => {
      subs.delete(fn);
      stopIfIdle();
    };
  }, [reduced, active]);
}

/** Shared cadences (seconds per cycle) — one breathing rate across surfaces. */
export const CADENCE = {
  laneDash: 46, // dash drift along shipping lanes
  vesselDrift: 210, // full lane traversal
  nodeBreath: 4.2, // at-risk facility luminance breath
  portRing: 8, // berthing-activity ring
  pulse: 2.0, // disrupted-facility pulse ring
};
