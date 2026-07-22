import { useEffect, useMemo, useState } from 'react';
import type { RiskTier } from '@/types';

/**
 * chartTokens — the visualization color foundation.
 *
 * Every imperative color consumer (Recharts props, Mapbox paint expressions,
 * canvas, inline SVG) MUST read colors from here instead of hardcoding hex.
 * Values are resolved from the CSS variables in src/styles/tokens.css at call
 * time, so they are always correct for the active theme; subscribe with
 * `onThemeChange` (or the `useChartTokens` hook) to re-render on toggle.
 *
 * Semantic rules (mirrors tokens.css):
 *  - `accent`      → Sodium. Brand/interaction/selection. NEVER risk.
 *  - `tier(...)`   → operational risk ONLY.
 *  - `categorical` → unrelated series (corridors, refineries, vessels,
 *    suppliers, crude grades, agents, scenarios). Muted below tier
 *    saturation so categories can't be misread as risk.
 *  - `TRUST_STATES`→ data-quality/confidence. Neutral colors + a REQUIRED
 *    glyph so the state is never encoded by color alone. Risk and confidence
 *    are different axes and must never share a visual scale.
 */

/** Read one CSS variable (space-separated RGB channels) as a CSS color. */
export function cssVar(name: string, alpha = 1): string {
  if (typeof document === 'undefined') return 'rgb(128 128 128)';
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  if (!raw) return 'rgb(128 128 128)';
  return alpha === 1 ? `rgb(${raw})` : `rgb(${raw} / ${alpha})`;
}

const TIER_VAR: Record<RiskTier, string> = {
  optimal: '--c-tier-optimal',
  early_friction: '--c-tier-friction',
  significant_disruption: '--c-tier-disruption',
  critical_crisis: '--c-tier-crisis',
};

export interface ChartTokens {
  /** Surfaces & structure */
  bg: string; // app background (tooltip/popover fill on maps)
  surface: string; // panel fill (Recharts tooltip background)
  grid: string; // chart gridlines (Bronze, subtle)
  gridHi: string; // emphasized axis lines (Brass)
  /** Text */
  ink: string; // primary labels
  haze: string; // axis ticks, secondary labels
  /** Accent — brand/interaction/selection only */
  accent: string;
  accentHi: string;
  accentDeep: string;
  /** Risk (operational risk ONLY) */
  tier: (t: RiskTier) => string;
  tierRamp: [string, string, string, string]; // optimal → crisis, for heat ramps
  /** Categorical series — unrelated categories, never risk */
  categorical: string[];
  /**
   * Semantic data roles — identity-safe hue assignments (Option 2: roles come
   * from the existing token families; no blue/indigo/teal/purple hue families
   * enter the system). Charts assign by MEANING, so the same meaning is the
   * same color on every page:
   *  - healthy/warning/elevated/critical: the tier ramp (risk semantics)
   *  - info:       neutral parchment — reference/context series
   *  - prediction: rosewood — forecast series (ALWAYS also dashed/banded)
   *  - logistics:  sage — movement/shipping/delivery series
   *  - analytics:  copper — derived/computed series
   *  - primary:    Sodium — the one highlighted series of a chart, never risk
   */
  role: {
    healthy: string;
    warning: string;
    elevated: string;
    critical: string;
    info: string;
    prediction: string;
    logistics: string;
    analytics: string;
    primary: string;
  };
}

/** Resolve the full token set for the active theme. Cheap; call per render. */
export function chartTokens(alpha = 1): ChartTokens {
  return {
    bg: cssVar('--c-abyss', alpha),
    surface: cssVar('--c-hull', alpha),
    grid: cssVar('--c-rule', alpha),
    gridHi: cssVar('--c-rule-hi', alpha),
    ink: cssVar('--c-ink', alpha),
    haze: cssVar('--c-haze', alpha),
    accent: cssVar('--c-beacon', alpha),
    accentHi: cssVar('--c-beacon-hi', alpha),
    accentDeep: cssVar('--c-beacon-deep', alpha),
    tier: (t: RiskTier) => cssVar(TIER_VAR[t], alpha),
    tierRamp: [
      cssVar('--c-tier-optimal', alpha),
      cssVar('--c-tier-friction', alpha),
      cssVar('--c-tier-disruption', alpha),
      cssVar('--c-tier-crisis', alpha),
    ],
    categorical: [1, 2, 3, 4, 5, 6].map((i) => cssVar(`--c-cat-${i}`, alpha)),
    role: {
      healthy: cssVar('--c-tier-optimal', alpha),
      warning: cssVar('--c-tier-friction', alpha),
      elevated: cssVar('--c-tier-disruption', alpha),
      critical: cssVar('--c-tier-crisis', alpha),
      info: cssVar('--c-cat-6', alpha), // parchment
      prediction: cssVar('--c-cat-3', alpha), // rosewood (+ dash/band styling)
      logistics: cssVar('--c-cat-4', alpha), // sage
      analytics: cssVar('--c-cat-5', alpha), // copper
      primary: cssVar('--c-beacon', alpha),
    },
  };
}

/** Recharts tooltip contentStyle, theme-correct. Spread into `contentStyle`. */
export function tooltipStyle(): Record<string, string> {
  return {
    background: cssVar('--c-hull'),
    border: `1px solid ${cssVar('--c-rule-hi')}`,
    borderRadius: '3px',
    color: cssVar('--c-ink'),
    fontSize: '12px',
  };
}

/**
 * Trust / data-quality states — confidence axis, NOT the risk axis.
 * Color is always neutral-family; `glyph` (and label) is mandatory in UI so
 * the state survives color-blindness and grayscale. Never style these with
 * tier colors.
 */
export const TRUST_STATES = {
  verified: { label: 'Verified', glyph: '◆', varName: '--c-ink' },
  provisional: { label: 'Provisional', glyph: '◇', varName: '--c-haze' },
  degraded: { label: 'Degraded feed', glyph: '▽', varName: '--c-haze' },
  stale: { label: 'Stale', glyph: '◷', varName: '--c-haze' },
  unverified: { label: 'Unverified', glyph: '?', varName: '--c-haze' },
  unavailable: { label: 'Unavailable', glyph: '—', varName: '--c-rule-hi' },
} as const;

export type TrustState = keyof typeof TRUST_STATES;

export function trustColor(state: TrustState, alpha = 1): string {
  return cssVar(TRUST_STATES[state].varName, alpha);
}

/* ------------------------------------------------------------------ */
/* Theme-change subscription                                           */
/* ------------------------------------------------------------------ */

type Listener = () => void;
const listeners = new Set<Listener>();
let observer: MutationObserver | null = null;

function ensureObserver() {
  if (observer || typeof document === 'undefined') return;
  observer = new MutationObserver(() => listeners.forEach((l) => l()));
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class'],
  });
}

/** Subscribe to theme flips (class change on <html>). Returns unsubscribe. */
export function onThemeChange(listener: Listener): () => void {
  ensureObserver();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** React hook: theme-reactive chart tokens. Re-resolves on theme toggle. */
export function useChartTokens(): ChartTokens {
  const [tick, setTick] = useState(0);
  useEffect(() => onThemeChange(() => setTick((t) => t + 1)), []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => chartTokens(), [tick]);
}
