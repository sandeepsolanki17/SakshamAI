import { cssVar } from '@/lib/chartTokens';

/**
 * viz/palette — the single source of visual truth for every map surface.
 * All colors resolve through the live CSS tokens (theme-correct, updates on
 * theme switch via chartTokens.onThemeChange in consumers). No map surface
 * defines its own colors: Landing, Board, Globe and Heatmap all import from
 * here, so they cannot diverge.
 */

export type TierKey = 'optimal' | 'friction' | 'disruption' | 'crisis';

/** rgb(...) string for a tier at optional alpha — for CSS/SVG consumers. */
export function tierColor(tier: TierKey, alpha = 1): string {
  return cssVar(`--c-tier-${tier}`, alpha);
}

/** Sodium accent — the single non-tier brand color (CSS/SVG). */
export function accentColor(alpha = 1): string {
  return cssVar('--c-beacon', alpha);
}

/* ------------------------------------------------------------------ */
/* Mapbox-compatible hex colors                                        */
/* Mapbox GL JS cannot parse CSS Color Level 4 space-separated rgb()   */
/* (e.g. "rgb(255 158 44)"). These helpers resolve CSS variables to    */
/* #RRGGBB hex strings that Mapbox's internal parser accepts.          */
/* ------------------------------------------------------------------ */

/** Convert space-separated R G B channels (from CSS var value) to #RRGGBB. */
function rgbToHex(raw: string, fallback: string): string {
  const parts = raw.split(/\s+/).map(Number);
  if (parts.length < 3 || parts.some(Number.isNaN)) return fallback;
  const [r, g, b] = parts;
  // eslint-disable-next-line no-bitwise
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

/** Resolve a CSS variable to a #RRGGBB hex string for Mapbox paint. */
export function cssHex(varName: string, fallback = '#808080'): string {
  if (typeof document === 'undefined') return fallback;
  const raw = getComputedStyle(document.documentElement).getPropertyValue(varName).trim();
  return raw ? rgbToHex(raw, fallback) : fallback;
}

/** Tier color as #RRGGBB for Mapbox data-driven styling. */
export function tierHexColor(tier: TierKey): string {
  return cssHex(`--c-tier-${tier}`);
}

/** Sodium accent as #RRGGBB for Mapbox data-driven styling. */
export function accentHexColor(): string {
  return cssHex('--c-beacon');
}

/** Facility status → tier key (mirrors STATUS_TIER but local to the engine). */
export const STATUS_TO_TIER: Record<'normal' | 'at_risk' | 'disrupted', TierKey> = {
  normal: 'optimal',
  at_risk: 'disruption',
  disrupted: 'crisis',
};

/** RiskTier (domain) → tier key (palette). */
export const RISK_TO_TIER: Record<string, TierKey> = {
  optimal: 'optimal',
  early_friction: 'friction',
  significant_disruption: 'disruption',
  critical_crisis: 'crisis',
};

/** Core surface colors. */
export const surface = {
  ocean: () => cssVar('--c-abyss'),
  oceanShallow: () => cssVar('--c-steel', 0.5),
  land: () => cssVar('--c-steel', 0.72),
  landEdge: () => cssVar('--c-beacon', 0.5),
  neighborLand: () => cssVar('--c-steel', 0.34),
  neighborEdge: () => cssVar('--c-haze', 0.22),
  graticule: () => cssVar('--c-rule', 0.4),
  labels: () => cssVar('--c-haze', 0.75),
  labelsFaint: () => cssVar('--c-haze', 0.45),
};

/** Line grammar — one weight/dash law for every surface. */
export const lines = {
  pipeline: { color: () => cssVar('--c-rule-hi', 0.9), width: 1.1, dash: '5 3' },
  rail: { color: () => cssVar('--c-tier-optimal', 0.55), width: 0.9, dash: '1 3' },
  lane: { width: 1.2, dash: '7 5' }, // color comes from corridor tier
  laneCasing: { color: () => cssVar('--c-abyss', 0.65), width: 3.4 },
};

/** Glow law — blur radius / opacity caps. Glow is signal, never decoration. */
export const glow = {
  corridorBlur: 3.2,
  corridorOpacity: 0.34,
  selectionBlur: 2.4,
  selectionOpacity: 0.5,
};

/** Vessel + facility glyph sizing (SVG user units at the schematic scale). */
export const glyphs = {
  refinery: 4.4,
  port: 3.9,
  lng: 3.5,
  vessel: 2.1,
  vesselDeviating: 2.6,
  hitTarget: 9,
};

/** Selection / hover states. */
export const states = {
  hoverRing: () => cssVar('--c-ink', 0.85),
  selectionRing: () => cssVar('--c-beacon'),
  dimOpacity: 0.22, // everything outside an incident focus
};
