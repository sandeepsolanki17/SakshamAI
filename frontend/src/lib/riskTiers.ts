import type { RiskTier } from '@/types';

/** Tier band definitions — the one schema element the whole platform depends on. */
export const TIER_ORDER: RiskTier[] = [
  'critical_crisis',
  'significant_disruption',
  'early_friction',
  'optimal',
];

interface TierMeta {
  tier: RiskTier;
  label: string;
  short: string;
  min: number;
  max: number;
  /** Tailwind token key under `tier.*` and the matching CSS var name. */
  colorVar: string;
  hex: string;
}

export const TIERS: Record<RiskTier, TierMeta> = {
  optimal: {
    tier: 'optimal',
    label: 'Optimal',
    short: 'OK',
    min: 85,
    max: 100,
    colorVar: '--c-tier-optimal',
    hex: '#3DAE6B',
  },
  early_friction: {
    tier: 'early_friction',
    label: 'Early Friction',
    short: 'FRICTION',
    min: 65,
    max: 84,
    colorVar: '--c-tier-friction',
    hex: '#E7B93A',
  },
  significant_disruption: {
    tier: 'significant_disruption',
    label: 'Significant Disruption',
    short: 'DISRUPTION',
    min: 40,
    max: 64,
    colorVar: '--c-tier-disruption',
    hex: '#E4691F',
  },
  critical_crisis: {
    tier: 'critical_crisis',
    label: 'Critical Crisis',
    short: 'CRISIS',
    min: 0,
    max: 39,
    colorVar: '--c-tier-crisis',
    hex: '#E5484D',
  },
};

/** Map a 0–100 hazard score to its tier. Higher score = safer (optimal). */
export function tierForScore(score: number): RiskTier {
  const s = Math.max(0, Math.min(100, score));
  if (s >= 85) return 'optimal';
  if (s >= 65) return 'early_friction';
  if (s >= 40) return 'significant_disruption';
  return 'critical_crisis';
}

export function tierMeta(tier: RiskTier): TierMeta {
  return TIERS[tier];
}

/**
 * Tier color for imperative consumers (Recharts fills, Mapbox paint, SVG).
 * Resolves the CSS variable at call time so it is correct in BOTH themes;
 * the static `hex` (dark palette) is only the non-DOM fallback (SSR/tests).
 * Consumers needing `${hex}55`-style alpha should use `tierColor(t, alpha)`.
 */
export function tierHex(tier: RiskTier): string {
  if (typeof window === 'undefined') return TIERS[tier].hex;
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue(TIERS[tier].colorVar)
    .trim();
  return raw ? `rgb(${raw})` : TIERS[tier].hex;
}

/** Theme-correct tier color with alpha. */
export function tierColor(tier: RiskTier, alpha = 1): string {
  return cssColor(TIERS[tier].colorVar, alpha);
}

/** Tailwind/CSS color key suffix for a tier (`tier.<key>` / `--c-tier-<key>`). */
export function tierColorKey(tier: RiskTier): 'optimal' | 'friction' | 'disruption' | 'crisis' {
  switch (tier) {
    case 'early_friction':
      return 'friction';
    case 'significant_disruption':
      return 'disruption';
    case 'critical_crisis':
      return 'crisis';
    default:
      return 'optimal';
  }
}

/** Resolve a CSS-variable color to an rgb() string for imperative consumers. */
export function cssColor(varName: string, alpha = 1): string {
  if (typeof window === 'undefined') return '#ffffff';
  const raw = getComputedStyle(document.documentElement)
    .getPropertyValue(varName)
    .trim();
  if (!raw) return '#ffffff';
  return alpha === 1 ? `rgb(${raw})` : `rgb(${raw} / ${alpha})`;
}
