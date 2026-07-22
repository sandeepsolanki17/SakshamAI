import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { PolarAngleAxis, RadialBar, RadialBarChart } from 'recharts';
import { CountUp } from './CountUp';
import { cssColor, tierForScore, tierHex, tierMeta } from '@/lib/riskTiers';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { cn } from '@/lib/cn';

const START_ANGLE = 220;
const END_ANGLE = -40;
const SWEEP = START_ANGLE - END_ANGLE; // 260°

/** Angle (deg, standard math orientation) for a given 0–100 score. */
function angleForScore(score: number): number {
  return START_ANGLE - (score / 100) * SWEEP;
}

interface GaugeProps {
  score: number;
  confidence?: number;
  size?: number;
  degraded?: boolean;
}

/**
 * The signature hazard instrument: a Recharts RadialBar arc (colored by tier,
 * animated sweep) over a tick bezel, with a rotating needle and count-up digits.
 */
export function Gauge({ score, confidence, size = 240, degraded = false }: GaugeProps) {
  const reduced = useReducedMotion();
  const tier = tierForScore(score);
  const color = tierHex(tier);
  const cx = size / 2;
  const cy = size / 2;
  const r = size / 2;

  const ticks = useMemo(() => {
    // Major ticks every 10, band boundaries emphasized.
    return Array.from({ length: 11 }, (_, i) => {
      const val = i * 10;
      const a = (angleForScore(val) * Math.PI) / 180;
      const rOuter = r - 6;
      const rInner = r - (val % 20 === 0 ? 16 : 11);
      return {
        val,
        x1: cx + Math.cos(a) * rInner,
        y1: cy - Math.sin(a) * rInner,
        x2: cx + Math.cos(a) * rOuter,
        y2: cy - Math.sin(a) * rOuter,
        major: val % 20 === 0,
      };
    });
  }, [cx, cy, r]);

  const needleAngle = angleForScore(score);
  const needleLen = r - 30;
  const needleRad = (needleAngle * Math.PI) / 180;
  const nx = cx + Math.cos(needleRad) * needleLen;
  const ny = cy - Math.sin(needleRad) * needleLen;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <RadialBarChart
        width={size}
        height={size}
        cx={cx}
        cy={cy}
        innerRadius={r - 22}
        outerRadius={r - 4}
        startAngle={START_ANGLE}
        endAngle={END_ANGLE}
        data={[{ value: Math.max(0, Math.min(100, score)), fill: color }]}
        barSize={18}
      >
        <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
        <RadialBar
          background={{ fill: cssColor('--c-rule', 0.35) }}
          dataKey="value"
          cornerRadius={3}
          isAnimationActive={!reduced}
          animationDuration={1100}
          animationEasing="ease-out"
        />
      </RadialBarChart>

      {/* Tick bezel + needle overlay */}
      <svg
        className="pointer-events-none absolute inset-0"
        width={size}
        height={size}
        aria-hidden
      >
        {ticks.map((t) => (
          <line
            key={t.val}
            x1={t.x1}
            y1={t.y1}
            x2={t.x2}
            y2={t.y2}
            stroke={t.major ? 'rgb(var(--c-mute))' : 'rgb(var(--c-hairline))'}
            strokeWidth={t.major ? 1.5 : 1}
          />
        ))}
        {/* Needle */}
        <motion.line
          x1={cx}
          y1={cy}
          x2={nx}
          y2={ny}
          stroke={color}
          strokeWidth={2.5}
          strokeLinecap="round"
          initial={false}
          animate={{ x2: nx, y2: ny }}
          transition={reduced ? { duration: 0 } : { type: 'spring', stiffness: 60, damping: 14 }}
        />
        <circle cx={cx} cy={cy} r={5} fill={color} />
        <circle cx={cx} cy={cy} r={9} fill="none" stroke={color} strokeOpacity={0.35} />
      </svg>

      {/* Center readout */}
      <div className="absolute inset-0 flex flex-col items-center justify-center pt-4">
        <span className="eyebrow mb-1">Hazard Index</span>
        <div
          className={cn('display-expanded font-mono leading-none tabular-nums')}
          style={{ color, fontSize: size * 0.26 }}
        >
          <CountUp value={Math.round(score)} />
        </div>
        <span className="mt-1 font-mono text-2xs text-mute">/ 100</span>
        <div className="mt-2 flex items-center gap-1.5">
          <span
            className="h-1.5 w-1.5 rounded-full"
            style={{ backgroundColor: color }}
            aria-hidden
          />
          <span
            className="font-mono text-2xs uppercase tracking-wider"
            style={{ color }}
          >
            {tierMeta(tier).label}
          </span>
        </div>
        {confidence != null && (
          <span className="mt-1 font-mono text-[10px] uppercase tracking-wider text-mute/70">
            conf {confidence.toFixed(2)}
            {degraded && <span className="text-tier-friction"> · partial</span>}
          </span>
        )}
      </div>
    </div>
  );
}
