import React from 'react';
import { AnimatePresence, motion } from 'framer-motion';

/**
 * Shared timing curves grounded in Frequency of Use:
 * - High-frequency controls use ultra-snappy MICRO_FAST transitions.
 * - Stateful swaps use crisp STATE_SNAP curves.
 * - Once-only editorial entrances use deliberate ENTRANCE_MASK wipes.
 */
export const MICRO_FAST = {
  duration: 0.12,
  ease: [0.22, 1, 0.36, 1] as const,
};

export const STATE_SNAP = {
  duration: 0.22,
  ease: [0.22, 1, 0.36, 1] as const,
};

export const ENTRANCE_MASK = {
  duration: 0.72,
  ease: [0.19, 1, 0.22, 1] as const,
};

export const RUBBER_SPRING = {
  type: 'spring' as const,
  stiffness: 420,
  damping: 26,
  mass: 0.7,
};

/**
 * Crossfade icons with a blur — morphs instead of hard-swapping.
 */
export function BlurMorphIcon({
  iconKey,
  children,
  className = 'inline-flex items-center justify-center',
}: {
  iconKey: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <span className={`relative ${className}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={iconKey}
          initial={{ opacity: 0, scale: 0.72, filter: 'blur(5px)' }}
          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
          exit={{ opacity: 0, scale: 0.72, filter: 'blur(5px)' }}
          transition={STATE_SNAP}
          className="inline-flex items-center justify-center"
        >
          {children}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/**
 * Masked entrance wipe — uses clip-path inset instead of a plain opacity fade.
 */
export function MaskReveal({
  children,
  direction = 'up',
  delay = 0,
  className = '',
  inView = true,
}: {
  children: React.ReactNode;
  direction?: 'up' | 'left' | 'right';
  delay?: number;
  className?: string;
  inView?: boolean;
}) {
  const hiddenClip =
    direction === 'left'
      ? 'inset(0% 100% 0% 0%)'
      : direction === 'right'
      ? 'inset(0% 0% 0% 100%)'
      : 'inset(0% 0% 100% 0%)';

  const hiddenY = direction === 'up' ? 14 : 0;

  if (!inView) {
    return (
      <motion.div
        initial={{ clipPath: hiddenClip, y: hiddenY, opacity: 0.92 }}
        animate={{ clipPath: 'inset(0% 0% 0% 0%)', y: 0, opacity: 1 }}
        transition={{ ...ENTRANCE_MASK, delay }}
        className={className}
      >
        {children}
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ clipPath: hiddenClip, y: hiddenY, opacity: 0.92 }}
      whileInView={{ clipPath: 'inset(0% 0% 0% 0%)', y: 0, opacity: 1 }}
      viewport={{ once: true, amount: 0.14 }}
      transition={{ ...ENTRANCE_MASK, delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
