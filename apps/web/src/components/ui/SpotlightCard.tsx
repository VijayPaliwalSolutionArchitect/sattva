import { useRef, type MouseEvent, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
  elevated?: boolean;
  delay?: number;
}

/**
 * Interactive Bento Card with GPU-composited entrance animation, hover lift,
 * and pointer-tracking Azure Dark / Amber Light spotlight + gradient border mask (.sattva-fx).
 */
export function SpotlightCard({
  children,
  className = '',
  elevated = false,
  delay = 0,
}: SpotlightCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const cardRef = useRef<HTMLDivElement | null>(null);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    cardRef.current.style.setProperty('--mx', `${e.clientX - rect.left}px`);
    cardRef.current.style.setProperty('--my', `${e.clientY - rect.top}px`);
  };

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      whileHover={prefersReducedMotion ? undefined : { y: -3 }}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, delay, ease: [0.16, 1, 0.3, 1] }}
      className={`sattva-fx overflow-hidden rounded-[18px] border border-[var(--sattva-border-subtle)] transition-shadow duration-200 hover:shadow-lg ${
        elevated ? 'bg-[var(--sattva-bg-elevated)]' : 'bg-[var(--sattva-bg-surface)]'
      } ${className}`}
    >
      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  );
}
