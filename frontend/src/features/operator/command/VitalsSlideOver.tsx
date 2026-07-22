import { useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useReducedMotion } from '@/lib/useReducedMotion';
import { cn } from '@/lib/cn';

/**
 * VitalsSlideOver — the drill-down surface for the Operator Vitals Bar.
 * Deliberately the SAME slide-over anatomy as AlertDrawer (backdrop +
 * right-anchored aside, spring-in, Esc/backdrop close) so the app has one
 * slide-over interaction, not two. Content is whatever full panel the
 * pressed vital owns — nothing summarized, nothing removed.
 */
export function VitalsSlideOver({
  title,
  open,
  onClose,
  children,
}: {
  title: string;
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const reduced = useReducedMotion();
  const closeRef = useRef<HTMLButtonElement>(null);
  const restoreRef = useRef<HTMLElement | null>(null);

  // Esc close + focus management (mirror of the drawer/dialog pattern).
  useEffect(() => {
    if (!open) {
      restoreRef.current?.focus?.();
      restoreRef.current = null;
      return;
    }
    restoreRef.current = document.activeElement as HTMLElement | null;
    requestAnimationFrame(() => closeRef.current?.focus());
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            className="fixed inset-0 z-50 bg-abyss/50 backdrop-blur-sm"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            aria-hidden
          />
          <motion.aside
            role="dialog"
            aria-label={title}
            className="fixed right-0 top-0 z-50 flex h-full w-[min(30rem,100vw)] flex-col border-l border-rule bg-hull shadow-e2"
            initial={reduced ? { opacity: 0 } : { x: '100%' }}
            animate={reduced ? { opacity: 1 } : { x: 0 }}
            exit={reduced ? { opacity: 0 } : { x: '100%' }}
            transition={{ type: 'spring', stiffness: 300, damping: 34 }}
          >
            <header className="flex items-center justify-between border-b border-rule px-4 py-3">
              <h2 className="font-display text-sm font-bold uppercase tracking-wide text-ink">{title}</h2>
              <button
                ref={closeRef}
                onClick={onClose}
                aria-label="Close panel"
                className={cn(
                  'flex h-7 w-7 items-center justify-center rounded-sm border border-hairline font-mono text-sm text-mute',
                  'transition-colors hover:border-beacon hover:text-beacon focus-visible:outline focus-visible:outline-2 focus-visible:outline-beacon',
                )}
              >
                ✕
              </button>
            </header>
            <div className="flex-1 overflow-y-auto p-4">{children}</div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
