import { Outlet, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { TopNav } from './TopNav';
import { Toaster } from '@/components/ui/Toaster';
import { DegradedBanner } from './DegradedBanner';
import { AlertTicker } from './AlertTicker';
import { AlertDrawer } from '@/features/alerts/AlertDrawer';
import { AssistantDock } from '@/features/assistant/AssistantDock';
import { CommandPalette } from '@/components/command/CommandPalette';
import { useReducedMotion } from '@/lib/useReducedMotion';

/** Persistent chrome around every authenticated view. */
export function AppShell() {
  const location = useLocation();
  const reduced = useReducedMotion();

  return (
    <div className="flex h-full flex-col">
      <TopNav />
      <AlertTicker />
      <DegradedBanner />
      <main className="flex-1 overflow-y-auto">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={reduced ? { opacity: 0 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduced ? { opacity: 0 } : { opacity: 0, y: -8 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="h-full"
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>
      <Toaster />
      <AlertDrawer />
      <AssistantDock />
      <CommandPalette />
    </div>
  );
}
