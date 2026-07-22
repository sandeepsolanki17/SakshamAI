import { motion } from 'framer-motion';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { cn } from '@/lib/cn';

/**
 * Aceternity-style spotlight — a soft beacon glow for hero moments only
 * (login, loading, globe overlay). Pure CSS/SVG, no Three.js. Static under
 * reduced motion.
 */
export function Spotlight({
  className,
  fill = 'rgb(var(--c-beacon))',
}: {
  className?: string;
  fill?: string;
}) {
  const reduced = useReducedMotion();
  return (
    <motion.svg
      className={cn('pointer-events-none absolute z-0 h-[169%] w-[138%] opacity-30', className)}
      viewBox="0 0 3787 2842"
      fill="none"
      aria-hidden
      initial={reduced ? { opacity: 0.25 } : { opacity: 0, x: -60 }}
      animate={reduced ? { opacity: 0.25 } : { opacity: 0.3, x: 0 }}
      transition={{ duration: 1.4, ease: 'easeOut' }}
    >
      <g filter="url(#spotlight-blur)">
        <ellipse
          cx="1924.71"
          cy="273.501"
          rx="1924.71"
          ry="273.501"
          transform="matrix(-0.822377 -0.568943 -0.568943 0.822377 3631.88 2291.09)"
          fill={fill}
          fillOpacity="0.22"
        />
      </g>
      <defs>
        <filter id="spotlight-blur" x="0" y="0" width="3787" height="2842" filterUnits="userSpaceOnUse">
          <feGaussianBlur stdDeviation="151" />
        </filter>
      </defs>
    </motion.svg>
  );
}
