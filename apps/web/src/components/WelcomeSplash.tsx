import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';

/**
 * Serene, ultra-light Welcome Shower shown once per session on first landing.
 * Parts smoothly after ~1.2s (or immediately on click) while honoring reduced motion.
 */
export function WelcomeSplash() {
  const prefersReducedMotion = useReducedMotion();
  const [visible, setVisible] = useState(() => {
    try {
      return !sessionStorage.getItem('sattva-welcomed');
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!visible) return;
    const timer = window.setTimeout(
      () => {
        try {
          sessionStorage.setItem('sattva-welcomed', '1');
        } catch {
          // ignore
        }
        setVisible(false);
      },
      prefersReducedMotion ? 250 : 1200,
    );
    return () => window.clearTimeout(timer);
  }, [visible, prefersReducedMotion]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          role="status"
          aria-label="Welcome to Sattva"
          onClick={() => setVisible(false)}
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="no-print fixed inset-0 z-[60] flex cursor-pointer flex-col items-center justify-center bg-[var(--sattva-bg-base)]/95 backdrop-blur-2xl"
        >
          {/* Gentle ambient shower orb */}
          <motion.div
            initial={prefersReducedMotion ? false : { scale: 0.85, opacity: 0 }}
            animate={{ scale: 1.05, opacity: 1 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-center text-center"
          >
            <div className="mb-4 size-20 rounded-full bg-gradient-to-br from-azure-500/30 to-azure-300/10 blur-xl" />
            <span className="font-cursive text-6xl text-[var(--sattva-text-primary)] md:text-7xl">
              Sattva<span className="text-azure-500">.</span>
            </span>
            <p className="sattva-eyebrow mt-3 text-azure-300">
              Osho’s Wisdom · Free for All
            </p>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
