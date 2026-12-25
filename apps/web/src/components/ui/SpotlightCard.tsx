import { useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

interface SpotlightCardProps {
  children: ReactNode;
  className?: string;
  elevated?: boolean;
  delay?: number;
}

/**
 * Interactive Bento Card with graceful scroll-reveal, gentle hover lift,
 * and pointer-tracking Azure/Amber radial spotlight wash.
 */
export function SpotlightCard({
  children,
  className = '',
  elevated = false,
  delay = 0,
}: SpotlightCardProps) {
  const prefersReducedMotion = useReducedMotion();
  const cardRef = useRef<HTMLDivElement | null>(null);
  const [coords, setCoords] = useState({ x: 0, y: 0, active: false });

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    if (prefersReducedMotion || !cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    setCoords({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      active: true,
    });
  };

  return (
    <motion.div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setCoords((c) => ({ ...c, active: false }))}
      initial={prefersReducedMotion ? false : { opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      whileHover={prefersReducedMotion ? undefined : { y: -2 }}
      transition={{ duration: 0.34, delay, ease: [0.2, 0, 0, 1] }}
      className={`relative overflow-hidden rounded-[22px] border border-[var(--sattva-border-subtle)] transition-colors duration-200 hover:border-azure-300/60 ${
        elevated ? 'bg-[var(--sattva-bg-elevated)]' : 'bg-[var(--sattva-bg-surface)]'
      } ${className}`}
    >
      {/* Pointer-following subtle spotlight */}
      {!prefersReducedMotion && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: coords.active ? 1 : 0,
            background: `radial-gradient(360px circle at ${coords.x}px ${coords.y}px, rgba(0, 127, 255, 0.14), transparent 65%)`,
          }}
        />
      )}
      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  );
}
