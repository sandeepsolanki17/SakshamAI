import { ReferenceArea, ReferenceLine } from 'recharts';
import { chartTokens, cssVar } from '@/lib/chartTokens';

/**
 * chartElements — shared Recharts building blocks so every chart in the app
 * carries the same enterprise grammar: threshold markers, reference lines,
 * confidence bands and forecast styling are one implementation, not
 * per-chart improvisations. Part of the shared design language (U1).
 *
 * Usage: these are thin prop-factories + tiny components around Recharts
 * primitives; charts spread/mount them instead of hand-rolling styles.
 */

/** Dashed threshold line with an end label, e.g. SPR target, SLA floor. */
export function Threshold({
  y,
  label,
  tone = 'warning',
}: {
  y: number;
  label?: string;
  tone?: 'warning' | 'critical' | 'info';
}) {
  const t = chartTokens();
  const color =
    tone === 'critical' ? t.role.critical : tone === 'info' ? t.haze : t.role.warning;
  return (
    <ReferenceLine
      y={y}
      stroke={color}
      strokeDasharray="6 4"
      strokeWidth={1}
      label={
        label
          ? {
              value: label,
              position: 'insideTopRight',
              fill: color,
              fontSize: 9,
              fontFamily: 'Space Mono, monospace',
            }
          : undefined
      }
    />
  );
}

/** Vertical event marker (incident, decision, reroute issued). */
export function EventMarker({ x, label }: { x: string | number; label?: string }) {
  const t = chartTokens();
  return (
    <ReferenceLine
      x={x}
      stroke={t.gridHi}
      strokeDasharray="2 3"
      strokeWidth={1}
      label={
        label
          ? {
              value: label,
              position: 'insideTopLeft',
              fill: t.haze,
              fontSize: 9,
              fontFamily: 'Space Mono, monospace',
            }
          : undefined
      }
    />
  );
}

/** Shaded band between two y values — confidence interval / normal range. */
export function Band({
  y1,
  y2,
  tone = 'info',
}: {
  y1: number;
  y2: number;
  tone?: 'info' | 'prediction' | 'healthy';
}) {
  const t = chartTokens();
  const color =
    tone === 'prediction' ? t.role.prediction : tone === 'healthy' ? t.role.healthy : t.haze;
  return <ReferenceArea y1={y1} y2={y2} fill={color} fillOpacity={0.07} stroke="none" />;
}

/**
 * Forecast line styling — prediction series are ALWAYS dashed (rosewood is
 * not enough on its own; the dash carries the meaning through grayscale).
 * Spread into a Recharts <Line />.
 */
export function forecastLineProps() {
  const t = chartTokens();
  return {
    stroke: t.role.prediction,
    strokeDasharray: '5 4',
    strokeWidth: 1.5,
    dot: false as const,
  };
}

/** Standard axis tick style — one hierarchy across every chart. */
export function axisTick(emphasis: 'primary' | 'secondary' = 'secondary') {
  const t = chartTokens();
  return {
    fill: emphasis === 'primary' ? t.ink : t.haze,
    fontSize: emphasis === 'primary' ? 11 : 10,
    fontFamily: 'Space Mono, monospace',
  };
}

/** Cursor style for hover states (Recharts `cursor` prop on Tooltip). */
export function hoverCursor() {
  return { stroke: cssVar('--c-rule-hi'), strokeWidth: 1, strokeDasharray: '3 3' };
}
