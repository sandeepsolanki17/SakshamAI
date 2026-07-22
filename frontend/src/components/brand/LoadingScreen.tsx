import { motion } from 'framer-motion';
import { Wordmark } from './Wordmark';
import { Spotlight } from '@/components/fx/Spotlight';
import { useReducedMotion } from '@/lib/useReducedMotion';

/** Full-screen boot / suspense state with the सक्षम AI signature over jali. */
export function LoadingScreen({ label = 'Initializing command systems' }: { label?: string }) {
  const reduced = useReducedMotion();
  return (
    <div className="jali relative flex h-full min-h-screen w-full flex-col items-center justify-center overflow-hidden bg-abyss">
      <Spotlight className="-left-20 -top-40" />
      <div className="relative z-10 flex flex-col items-center gap-6">
        <motion.div
          initial={reduced ? { opacity: 0 } : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          <Wordmark size="lg" withTagline />
        </motion.div>

        {/* Scanning progress rail */}
        <div className="relative h-0.5 w-56 overflow-hidden rounded-full bg-steel">
          <motion.div
            className="absolute inset-y-0 w-1/3 rounded-full bg-beacon"
            initial={{ x: '-100%' }}
            animate={reduced ? { x: '120%' } : { x: ['-100%', '320%'] }}
            transition={reduced ? { duration: 0 } : { duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
          />
        </div>
        <p className="font-mono text-2xs uppercase tracking-ribbon text-haze">{label}…</p>
      </div>
    </div>
  );
}
