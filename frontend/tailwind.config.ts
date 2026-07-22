import type { Config } from 'tailwindcss';

/**
 * Tokens are the single source of truth from DESIGN.md ("Sodium Command"),
 * exposed as CSS variables (src/styles/tokens.css) so the same palette drives
 * Tailwind, Mapbox and Recharts (via src/lib/chartTokens.ts).
 * darkMode is class-based; `.light` on <html> flips to the light token set.
 */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        abyss: 'rgb(var(--c-abyss) / <alpha-value>)',
        hull: 'rgb(var(--c-hull) / <alpha-value>)',
        steel: 'rgb(var(--c-steel) / <alpha-value>)',
        rule: 'rgb(var(--c-rule) / <alpha-value>)',
        'rule-hi': 'rgb(var(--c-rule-hi) / <alpha-value>)',
        ink: 'rgb(var(--c-ink) / <alpha-value>)',
        haze: 'rgb(var(--c-haze) / <alpha-value>)',
        beacon: {
          DEFAULT: 'rgb(var(--c-beacon) / <alpha-value>)',
          hi: 'rgb(var(--c-beacon-hi) / <alpha-value>)',
          deep: 'rgb(var(--c-beacon-deep) / <alpha-value>)',
        },
        tier: {
          optimal: 'rgb(var(--c-tier-optimal) / <alpha-value>)',
          friction: 'rgb(var(--c-tier-friction) / <alpha-value>)',
          disruption: 'rgb(var(--c-tier-disruption) / <alpha-value>)',
          crisis: 'rgb(var(--c-tier-crisis) / <alpha-value>)',
        },
        cat: {
          1: 'rgb(var(--c-cat-1) / <alpha-value>)',
          2: 'rgb(var(--c-cat-2) / <alpha-value>)',
          3: 'rgb(var(--c-cat-3) / <alpha-value>)',
          4: 'rgb(var(--c-cat-4) / <alpha-value>)',
          5: 'rgb(var(--c-cat-5) / <alpha-value>)',
          6: 'rgb(var(--c-cat-6) / <alpha-value>)',
        },
        // Legacy aliases (retired as portals are reskinned in Phase 4).
        void: 'rgb(var(--c-void) / <alpha-value>)',
        surface: 'rgb(var(--c-surface) / <alpha-value>)',
        elevated: 'rgb(var(--c-elevated) / <alpha-value>)',
        hairline: 'rgb(var(--c-hairline) / <alpha-value>)',
        mute: 'rgb(var(--c-mute) / <alpha-value>)',
        signal: 'rgb(var(--c-signal) / <alpha-value>)',
        marigold: 'rgb(var(--c-marigold) / <alpha-value>)',
      },
      fontFamily: {
        display: ['Sarpanch', 'system-ui', 'sans-serif'],
        sans: ['Mukta', 'system-ui', 'sans-serif'],
        deva: ['"Rozha One"', 'Mukta', 'serif'],
        mono: ['"Space Mono"', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '1rem' }],
      },
      letterSpacing: {
        ribbon: '0.18em',
      },
      borderRadius: {
        // Near-square tactical geometry: tighter than Tailwind defaults.
        sm: '2px',
        DEFAULT: '3px',
        md: '5px',
        lg: '8px',
      },
      boxShadow: {
        // Elevation scale — theme-tuned values live in tokens.css (U1).
        e1: 'var(--elev-1)',
        e2: 'var(--elev-2)',
        panel: '0 1px 0 0 rgb(var(--c-rule) / 0.4), 0 24px 48px -24px rgb(0 0 0 / 0.7)',
        glow: '0 0 0 1px rgb(var(--c-beacon) / 0.4), 0 0 28px -4px rgb(var(--c-beacon) / 0.4)',
        marigold:
          '0 0 0 1px rgb(var(--c-beacon) / 0.5), 0 0 28px -4px rgb(var(--c-beacon) / 0.4)',
      },
      transitionTimingFunction: {
        // Named easings — no default linear/ease anywhere motion matters.
        'out-quart': 'cubic-bezier(0.25, 1, 0.5, 1)',
        'out-quint': 'cubic-bezier(0.22, 1, 0.36, 1)',
        'out-expo': 'cubic-bezier(0.16, 1, 0.3, 1)',
      },
      keyframes: {
        'ribbon-pulse': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.4' },
        },
        'ping-slow': {
          '0%': { transform: 'scale(1)', opacity: '0.7' },
          '100%': { transform: 'scale(2.4)', opacity: '0' },
        },
        marquee: {
          from: { transform: 'translateX(0)' },
          to: { transform: 'translateX(-50%)' },
        },
        shimmer: {
          from: { transform: 'translateX(-100%)' },
          to: { transform: 'translateX(100%)' },
        },
      },
      animation: {
        // `infinite` matters: these are live status indicators, not one-shot flourishes.
        'ribbon-pulse': 'ribbon-pulse 1.6s ease-in-out infinite',
        'ping-slow': 'ping-slow 1.8s cubic-bezier(0, 0, 0.2, 1) infinite',
        marquee: 'marquee 32s linear infinite',
        shimmer: 'shimmer 1.6s linear infinite',
      },
    },
  },
  plugins: [],
} satisfies Config;
