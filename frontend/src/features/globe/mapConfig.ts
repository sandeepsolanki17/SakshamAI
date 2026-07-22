import type { Map as MapboxMap } from 'mapbox-gl';
import type { Theme } from '@/store/themeStore';

export const MAPBOX_TOKEN = (import.meta.env.VITE_MAPBOX_TOKEN ?? '').trim();
// A valid Mapbox public token starts with `pk.` and is a 3-part JWT. Guard against
// whitespace-only / partially-pasted values so we never half-initialize the map.
export const HAS_TOKEN = /^pk\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/.test(MAPBOX_TOKEN);

/**
 * Both themes use satellite imagery so the globe always has real land/ocean
 * contrast — the prior `light-v11` style rendered a near-white blob in light mode.
 * The daylight vs command feel is carried by the atmosphere/fog + page chrome.
 */
export const styleForTheme = (_theme: Theme): string =>
  'mapbox://styles/mapbox/satellite-streets-v12';

/**
 * Force English place labels regardless of viewer locale. Mapbox styles default
 * to `{name}` (local script) — we rewrite every symbol layer's text-field to the
 * English name with a graceful fallback, fixing the prior Arabic/Cyrillic labels.
 */
export function forceEnglishLabels(map: MapboxMap) {
  const layers = map.getStyle()?.layers ?? [];
  for (const layer of layers) {
    if (layer.type !== 'symbol') continue;
    const layout = (layer.layout ?? {}) as Record<string, unknown>;
    if (!('text-field' in layout)) continue;
    try {
      map.setLayoutProperty(layer.id, 'text-field', [
        'coalesce',
        ['get', 'name_en'],
        ['get', 'name'],
      ]);
    } catch {
      /* some composite layers reject the set; skip them */
    }
  }
}

/** Atmospheric fog + space so the globe reads as a glowing planet, not a flat map. */
export function applyAtmosphere(map: MapboxMap, theme: Theme) {
  map.setFog(
    theme === 'light'
      ? {
          // Daylight treatment: neutral warm haze on a light page (never white,
          // never blue) — a soft sand horizon so the sphere separates cleanly.
          color: 'rgb(224, 214, 196)',
          'high-color': 'rgb(206, 188, 158)',
          'horizon-blend': 0.12,
          'space-color': 'rgb(176, 162, 140)',
          'star-intensity': 0,
        }
      : {
          // Signature amber globe: warm brown-black fog, a low-intensity sodium
          // (#FF9E2C-family) high-color glow, subtle horizon blend. Glow kept
          // restrained so operational overlays stay dominant.
          color: 'rgb(19, 14, 8)',
          'high-color': 'rgb(120, 70, 20)',
          'horizon-blend': 0.03,
          'space-color': 'rgb(8, 6, 4)',
          'star-intensity': 0.5,
        },
  );
}
