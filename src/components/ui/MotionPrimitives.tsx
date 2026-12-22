import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useAnimationFrame,
  useMotionValue,
  useSpring,
} from 'framer-motion';
import { Check, Search, X } from 'lucide-react';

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
      initial={{ clipPath: hiddenClip, y: hiddenY, opacity: 0.96 }}
      whileInView={{ clipPath: 'inset(0% 0% 0% 0%)', y: 0, opacity: 1 }}
      viewport={{ once: false, amount: 'some' }}
      transition={{ ...ENTRANCE_MASK, delay }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Editorial word-by-word rising text entrance.
 * Preserves crisp italic emphasis and never hides text permanently.
 */
export function EditorialHeadline({
  text,
  italicText,
  as = 'h2',
  className = '',
  delay = 0,
}: {
  text: string;
  italicText?: string;
  as?: 'h1' | 'h2' | 'h3';
  className?: string;
  delay?: number;
}) {
  const Tag = as;
  const leadWords = text.trim().split(/\s+/).filter(Boolean);
  const emWords = italicText ? italicText.trim().split(/\s+/).filter(Boolean) : [];
  const totalLead = leadWords.length;

  return (
    <Tag className={className}>
      {leadWords.map((word, idx) => (
        <span
          key={`l-${idx}`}
          className="inline-block overflow-hidden align-bottom pb-[0.06em] -mb-[0.06em]"
        >
          <motion.span
            className="inline-block"
            initial={{ y: '105%', opacity: 0 }}
            whileInView={{ y: '0%', opacity: 1 }}
            viewport={{ once: false, amount: 'some' }}
            transition={{
              duration: 0.68,
              delay: delay + idx * 0.042,
              ease: [0.19, 1, 0.22, 1],
            }}
          >
            {word}
            {idx < totalLead - 1 || emWords.length > 0 ? '\u00A0' : ''}
          </motion.span>
        </span>
      ))}
      {emWords.length > 0 && (
        <em className="italic">
          {emWords.map((word, idx) => (
            <span
              key={`e-${idx}`}
              className="inline-block overflow-hidden align-bottom pb-[0.06em] -mb-[0.06em]"
            >
              <motion.span
                className="inline-block"
                initial={{ y: '105%', opacity: 0 }}
                whileInView={{ y: '0%', opacity: 1 }}
                viewport={{ once: false, amount: 'some' }}
                transition={{
                  duration: 0.72,
                  delay: delay + (totalLead + idx) * 0.042,
                  ease: [0.19, 1, 0.22, 1],
                }}
              >
                {word}
                {idx < emWords.length - 1 ? '\u00A0' : ''}
              </motion.span>
            </span>
          ))}
        </em>
      )}
    </Tag>
  );
}

/**
 * Editorial shutter-sweep + cinematic scale-settle image entrance with silky hover zoom.
 * Never traps the image at 0% clip-path; the decorative veil glides away on scroll-in.
 */
export function EditorialImageReveal({
  src,
  alt,
  className = '',
  imgClassName = '',
  delay = 0,
  direction = 'left',
  children,
}: {
  src: string;
  alt: string;
  className?: string;
  imgClassName?: string;
  delay?: number;
  direction?: 'left' | 'right';
  children?: React.ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0.92, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: false, amount: 'some' }}
      transition={{ duration: 0.72, delay, ease: [0.16, 1, 0.3, 1] }}
      className={`group relative overflow-hidden ${className}`}
    >
      <motion.img
        src={src}
        alt={alt}
        loading="eager"
        decoding="async"
        initial={{ scale: 1.1 }}
        whileInView={{ scale: 1 }}
        viewport={{ once: false, amount: 'some' }}
        transition={{ duration: 1.15, delay, ease: [0.16, 1, 0.3, 1] }}
        className={`h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.045] ${imgClassName}`}
      />
      {/* Non-blocking luxury shutter sweep veil */}
      <motion.div
        aria-hidden="true"
        initial={{ scaleX: 1 }}
        whileInView={{ scaleX: 0 }}
        viewport={{ once: false, amount: 'some' }}
        transition={{ duration: 0.82, delay: delay + 0.04, ease: [0.22, 1, 0.36, 1] }}
        style={{
          transformOrigin: direction === 'left' ? 'right center' : 'left center',
          backgroundColor: 'var(--cml-bg-alt)',
        }}
        className="pointer-events-none absolute inset-0 z-10"
      />
      {/* Subtle gold edge gleam */}
      <motion.div
        aria-hidden="true"
        initial={{ x: direction === 'left' ? '-100%' : '100%', opacity: 0 }}
        whileInView={{ x: direction === 'left' ? '120%' : '-120%', opacity: [0, 0.24, 0] }}
        viewport={{ once: false, amount: 'some' }}
        transition={{ duration: 1.1, delay: delay + 0.14, ease: [0.16, 1, 0.3, 1] }}
        className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-r from-transparent via-[var(--cml-gold)] to-transparent"
      />
      {children}
    </motion.div>
  );
}

/**
 * 1a. Toggle squash — knob stretches horizontally as it slides, then lands round.
 */
export function SquashToggle({
  checked,
  onChange,
  label,
  tone = 'dark',
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  tone?: 'dark' | 'light';
}) {
  const [stretchKey, setStretchKey] = useState(0);

  const handleClick = () => {
    setStretchKey((k) => k + 1);
    onChange(!checked);
  };

  const trackBg = checked
    ? 'bg-[#D95F24] border-[#D95F24]'
    : tone === 'dark'
    ? 'bg-[#24211C] border-[#F5F1E8]/20'
    : 'bg-[#EAE2D3] border-[#DDD4C2]';

  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={handleClick}
      className="inline-flex cursor-pointer items-center gap-2.5 text-left"
    >
      <span
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full border p-[2px] transition-colors duration-200 ${trackBg}`}
      >
        <motion.span
          key={stretchKey}
          initial={false}
          animate={{
            x: checked ? 20 : 0,
            scaleX: stretchKey > 0 ? [1, 1.48, 0.92, 1] : 1,
            scaleY: stretchKey > 0 ? [1, 0.82, 1.06, 1] : 1,
          }}
          transition={{
            x: { type: 'spring', stiffness: 520, damping: 32 },
            scaleX: { duration: 0.34, times: [0, 0.35, 0.72, 1], ease: 'easeOut' },
            scaleY: { duration: 0.34, times: [0, 0.35, 0.72, 1], ease: 'easeOut' },
          }}
          style={{ transformOrigin: checked ? 'right center' : 'left center' }}
          className="block h-[18px] w-[18px] rounded-full bg-[#F5F1E8] shadow-sm"
        />
      </span>
      <span
        className={`text-[11.5px] font-medium whitespace-nowrap ${
          tone === 'dark' ? 'text-[#EAE2D3]' : 'text-[#11100E]'
        }`}
      >
        {label}
      </span>
    </button>
  );
}

/**
 * 1b. Hold to confirm — fill advances while pressed; releasing early drains smoothly back.
 */
export function HoldToConfirmButton({
  onConfirm,
  label = 'Hold to delete',
  holdingLabel = 'Keep holding…',
  confirmedLabel = 'Confirmed',
  holdMs = 950,
  className = '',
  fillClassName = 'bg-[#9E2D2A]',
}: {
  onConfirm: () => void;
  label?: string;
  holdingLabel?: string;
  confirmedLabel?: string;
  holdMs?: number;
  className?: string;
  fillClassName?: string;
}) {
  const [holding, setHolding] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [progress, setProgress] = useState(0);
  const progressRef = useRef(0);
  const holdingRef = useRef(false);
  const confirmedRef = useRef(false);

  holdingRef.current = holding;
  confirmedRef.current = confirmed;

  useAnimationFrame((_time, delta) => {
    if (confirmedRef.current) return;
    if (holdingRef.current) {
      const next = Math.min(1, progressRef.current + delta / holdMs);
      progressRef.current = next;
      setProgress(next);
      if (next >= 1) {
        confirmedRef.current = true;
        setConfirmed(true);
        setHolding(false);
        holdingRef.current = false;
        window.setTimeout(() => {
          onConfirm();
          window.setTimeout(() => {
            progressRef.current = 0;
            setProgress(0);
            confirmedRef.current = false;
            setConfirmed(false);
          }, 500);
        }, 380);
      }
    } else if (progressRef.current > 0) {
      // Drain back faster than fill so releasing early feels crisp & responsive
      const next = Math.max(0, progressRef.current - delta / (holdMs * 0.42));
      progressRef.current = next;
      setProgress(next);
    }
  });

  const startHold = () => {
    if (confirmedRef.current) return;
    setHolding(true);
  };

  const stopHold = () => {
    if (confirmedRef.current) return;
    setHolding(false);
  };

  return (
    <motion.button
      type="button"
      onPointerDown={startHold}
      onPointerUp={stopHold}
      onPointerLeave={stopHold}
      onPointerCancel={stopHold}
      onKeyDown={(e) => {
        if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) startHold();
      }}
      onKeyUp={(e) => {
        if (e.key === ' ' || e.key === 'Enter') stopHold();
      }}
      animate={{ scale: holding ? 0.97 : 1 }}
      transition={MICRO_FAST}
      className={`relative min-h-[42px] cursor-pointer select-none overflow-hidden border border-[#9E2D2A]/45 bg-[#1B1410] px-5 py-2.5 text-xs font-semibold text-[#F5E6DC] transition-colors ${className}`}
    >
      {/* Liquid fill track */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-0 left-0 origin-left ${fillClassName}`}
        style={{ width: `${Math.round(progress * 1000) / 10}%` }}
      />
      <span className="relative z-10 inline-flex items-center justify-center gap-2 whitespace-nowrap">
        <BlurMorphIcon iconKey={confirmed ? 'done' : holding ? 'hold' : 'idle'}>
          {confirmed ? (
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5" />
              {confirmedLabel}
            </span>
          ) : holding ? (
            <span>{holdingLabel}</span>
          ) : (
            <span>{label}</span>
          )}
        </BlurMorphIcon>
      </span>
    </motion.button>
  );
}

/**
 * 2. Magnetic button — body leans toward cursor, label leans further inside.
 */
export function MagneticButton({
  children,
  onClick,
  className = '',
  type = 'button',
  strength = 0.22,
  labelStrength = 0.42,
  title,
  'aria-label': ariaLabel,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  type?: 'button' | 'submit';
  strength?: number;
  labelStrength?: number;
  title?: string;
  'aria-label'?: string;
}) {
  const ref = useRef<HTMLButtonElement | null>(null);
  const bx = useMotionValue(0);
  const by = useMotionValue(0);
  const lx = useMotionValue(0);
  const ly = useMotionValue(0);

  const springCfg = { stiffness: 320, damping: 20, mass: 0.45 };
  const sbx = useSpring(bx, springCfg);
  const sby = useSpring(by, springCfg);
  const slx = useSpring(lx, springCfg);
  const sly = useSpring(ly, springCfg);

  const handleMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const el = ref.current;
    if (!el || e.pointerType === 'touch') return;
    const rect = el.getBoundingClientRect();
    const dx = Math.max(-28, Math.min(28, e.clientX - (rect.left + rect.width / 2)));
    const dy = Math.max(-18, Math.min(18, e.clientY - (rect.top + rect.height / 2)));
    bx.set(dx * strength);
    by.set(dy * strength);
    lx.set(dx * labelStrength);
    ly.set(dy * labelStrength);
  };

  const handleLeave = () => {
    bx.set(0);
    by.set(0);
    lx.set(0);
    ly.set(0);
  };

  return (
    <motion.button
      ref={ref}
      type={type}
      title={title}
      aria-label={ariaLabel}
      onClick={onClick}
      onPointerMove={handleMove}
      onPointerLeave={handleLeave}
      style={{ x: sbx, y: sby }}
      whileTap={{ scale: 0.96 }}
      className={className}
    >
      <motion.span
        style={{ x: slx, y: sly }}
        className="inline-flex items-center justify-center gap-2 whitespace-nowrap"
      >
        {children}
      </motion.span>
    </motion.button>
  );
}

/**
 * 3. Tap pill glide — leading edge shoots ahead first, trailing edge catches up after.
 */
export interface GlideTabOption<T extends string> {
  id: T;
  label: string;
  title?: string;
}

export function GlideTabBar<T extends string>({
  options,
  activeId,
  onSelect,
  pillClassName = 'bg-[#D95F24] rounded-full',
  containerClassName = 'border border-[#F5F1E8]/14 bg-[#1B1915] p-0.5 rounded-full',
  activeTextClassName = 'text-[#F5F1E8]',
  inactiveTextClassName = 'text-[#C9C1B4]/70 hover:text-[#F5F1E8]',
  buttonClassName = 'px-3 py-1.5 text-[11px] font-medium rounded-full',
}: {
  options: GlideTabOption<T>[];
  activeId: T;
  onSelect: (id: T) => void;
  pillClassName?: string;
  containerClassName?: string;
  activeTextClassName?: string;
  inactiveTextClassName?: string;
  buttonClassName?: string;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const btnRefs = useRef<Map<string, HTMLButtonElement>>(new Map());
  const prevIndexRef = useRef<number>(
    Math.max(0, options.findIndex((o) => o.id === activeId))
  );
  const [geom, setGeom] = useState<{ left: number; right: number; movingRight: boolean } | null>(
    null
  );

  useLayoutEffect(() => {
    const container = containerRef.current;
    const activeBtn = btnRefs.current.get(activeId);
    if (!container || !activeBtn) return;

    const cWidth = container.offsetWidth;
    const left = activeBtn.offsetLeft;
    const right = Math.max(0, cWidth - (left + activeBtn.offsetWidth));
    const nextIdx = options.findIndex((o) => o.id === activeId);
    const movingRight = nextIdx >= prevIndexRef.current;
    prevIndexRef.current = nextIdx;

    setGeom({ left, right, movingRight });
  }, [activeId, options]);

  useEffect(() => {
    const onResize = () => {
      const container = containerRef.current;
      const activeBtn = btnRefs.current.get(activeId);
      if (!container || !activeBtn) return;
      const left = activeBtn.offsetLeft;
      const right = Math.max(0, container.offsetWidth - (left + activeBtn.offsetWidth));
      setGeom((prev) => ({ left, right, movingRight: prev?.movingRight ?? true }));
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [activeId]);

  const leadSpring = { type: 'spring' as const, stiffness: 560, damping: 32, mass: 0.6 };
  const trailSpring = {
    type: 'spring' as const,
    stiffness: 250,
    damping: 26,
    mass: 0.85,
    delay: 0.055,
  };

  return (
    <div ref={containerRef} className={`relative inline-flex items-center ${containerClassName}`}>
      {geom && (
        <motion.span
          aria-hidden="true"
          initial={false}
          animate={{ left: geom.left, right: geom.right }}
          transition={{
            left: geom.movingRight ? trailSpring : leadSpring,
            right: geom.movingRight ? leadSpring : trailSpring,
          }}
          className={`pointer-events-none absolute bottom-[2px] top-[2px] ${pillClassName}`}
        />
      )}
      {options.map((opt) => {
        const active = opt.id === activeId;
        return (
          <button
            key={opt.id}
            ref={(el) => {
              if (el) btnRefs.current.set(opt.id, el);
              else btnRefs.current.delete(opt.id);
            }}
            type="button"
            title={opt.title}
            onClick={() => onSelect(opt.id)}
            className={`relative z-10 cursor-pointer whitespace-nowrap transition-opacity ${buttonClassName} ${
              active ? `${activeTextClassName} opacity-100` : `${inactiveTextClassName} opacity-75`
            }`}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}

/**
 * 4. Skeleton handoff — the shimmer itself wipes away to reveal the real content with no hard swap.
 */
export function SkeletonHandoff({
  contentKey,
  children,
  tone = 'dark',
  className = '',
  durationMs = 360,
}: {
  contentKey: string;
  children: React.ReactNode;
  tone?: 'dark' | 'light';
  className?: string;
  durationMs?: number;
}) {
  const [phase, setPhase] = useState<'reveal' | 'done'>('done');
  const firstMountRef = useRef(true);

  useEffect(() => {
    if (firstMountRef.current) {
      firstMountRef.current = false;
      return;
    }
    setPhase('reveal');
    const t = window.setTimeout(() => setPhase('done'), durationMs + 140);
    return () => window.clearTimeout(t);
  }, [contentKey, durationMs]);

  const shimmerGradient =
    tone === 'dark'
      ? 'linear-gradient(105deg, rgba(27,25,21,0.92) 0%, rgba(245,241,232,0.14) 48%, rgba(27,25,21,0.92) 100%)'
      : 'linear-gradient(105deg, rgba(234,226,211,0.95) 0%, rgba(255,255,255,0.65) 48%, rgba(234,226,211,0.95) 100%)';

  return (
    <div className={`relative overflow-hidden ${className}`}>
      <motion.div
        key={contentKey}
        initial={{ filter: 'blur(3px)', opacity: 0.65 }}
        animate={{ filter: 'blur(0px)', opacity: 1 }}
        transition={{ duration: durationMs / 1000, ease: [0.22, 1, 0.36, 1] }}
      >
        {children}
      </motion.div>

      <AnimatePresence>
        {phase === 'reveal' && (
          <motion.div
            key={`shimmer-${contentKey}`}
            aria-hidden="true"
            initial={{ clipPath: 'inset(0% 0% 0% 0%)', opacity: 0.92 }}
            animate={{ clipPath: 'inset(0% 0% 0% 100%)', opacity: 0.25 }}
            exit={{ opacity: 0 }}
            transition={{ duration: durationMs / 1000, ease: [0.19, 1, 0.22, 1] }}
            style={{ backgroundImage: shimmerGradient }}
            className="pointer-events-none absolute inset-0 z-10"
          />
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * 5. Button to progress — the button becomes the progress bar, confirms, then turns back.
 */
export function ProgressMorphButton({
  state,
  progress = 0,
  idleLabel,
  loadingLabel = 'Working…',
  doneLabel = 'Done',
  className = '',
  barTrackClass = 'bg-[#2A2620]',
  barFillClass = 'bg-[#D95F24]',
  onClick,
  type = 'button',
}: {
  state: 'idle' | 'loading' | 'done';
  progress?: number;
  idleLabel: React.ReactNode;
  loadingLabel?: string;
  doneLabel?: string;
  className?: string;
  barTrackClass?: string;
  barFillClass?: string;
  onClick?: () => void;
  type?: 'button' | 'submit';
}) {
  const isBar = state === 'loading';
  const clampedPct = Math.max(8, Math.min(100, Math.round(progress * 100)));

  return (
    <motion.button
      type={type}
      disabled={isBar}
      onClick={onClick}
      layout
      initial={false}
      animate={{
        height: isBar ? 14 : 44,
        borderRadius: isBar ? 999 : 0,
      }}
      transition={{ duration: 0.34, ease: [0.19, 1, 0.22, 1] }}
      whileTap={state === 'idle' ? { scale: 0.97 } : undefined}
      className={`relative inline-flex w-full cursor-pointer items-center justify-center overflow-hidden transition-colors ${
        isBar ? `${barTrackClass} cursor-default` : className
      }`}
      aria-label={isBar ? loadingLabel : undefined}
    >
      {isBar ? (
        <motion.span
          initial={{ scaleX: 0 }}
          animate={{ scaleX: clampedPct / 100 }}
          transition={{ duration: 0.26, ease: 'easeOut' }}
          className={`block h-full w-full origin-left ${barFillClass}`}
        />
      ) : (
        <BlurMorphIcon iconKey={state} className="inline-flex items-center gap-2 text-xs font-semibold">
          {state === 'done' ? (
            <span className="inline-flex items-center gap-1.5">
              <Check className="h-3.5 w-3.5" />
              {doneLabel}
            </span>
          ) : (
            idleLabel
          )}
        </BlurMorphIcon>
      )}
    </motion.button>
  );
}

/**
 * 6. Origin-aware menu — unfolds straight from the button corner that opened it.
 */
export function OriginMenu({
  open,
  onClose,
  trigger,
  children,
  origin = 'top right',
  panelClassName = 'right-0 top-full mt-2 w-60 rounded-xl border border-[#F5F1E8]/18 bg-[#11100E] p-2 shadow-2xl',
}: {
  open: boolean;
  onClose: () => void;
  trigger: React.ReactNode;
  children: React.ReactNode;
  origin?: 'top right' | 'top left' | 'bottom right' | 'bottom left';
  panelClassName?: string;
}) {
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  return (
    <div ref={wrapRef} className="relative inline-flex">
      {trigger}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, scale: 0.36 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.36 }}
            transition={{ type: 'spring', stiffness: 460, damping: 30, mass: 0.6 }}
            style={{ transformOrigin: origin }}
            className={`absolute z-50 ${panelClassName}`}
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * 7. Search expand — icon unrolls horizontally into the search field and slides aside.
 */
export function ExpandableSearch({
  value,
  onChange,
  placeholder = 'Search…',
  tone = 'dark',
  expandedWidth = 220,
  onSubmitFirst,
  results,
}: {
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  tone?: 'dark' | 'light';
  expandedWidth?: number;
  onSubmitFirst?: () => void;
  results?: React.ReactNode;
}) {
  const [open, setOpen] = useState(Boolean(value));
  const inputRef = useRef<HTMLInputElement | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (open) {
      const t = window.setTimeout(() => inputRef.current?.focus(), 60);
      return () => window.clearTimeout(t);
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: PointerEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node) && !value.trim()) {
        setOpen(false);
      }
    };
    document.addEventListener('pointerdown', onPointerDown);
    return () => document.removeEventListener('pointerdown', onPointerDown);
  }, [open, value]);

  const shellColors =
    tone === 'dark'
      ? open
        ? 'border-[#D95F24]/70 bg-[#1B1915] text-[#F5F1E8]'
        : 'border-[#F5F1E8]/20 bg-transparent text-[#EAE2D3] hover:border-[#F5F1E8]/55'
      : open
      ? 'border-[#D95F24] bg-white text-[#11100E]'
      : 'border-[#DDD4C2] bg-white text-[#5E574C] hover:border-[#D95F24] hover:text-[#11100E]';

  return (
    <div ref={wrapRef} className="relative flex items-center">
      <motion.div
        initial={false}
        animate={{ width: open ? expandedWidth : 38 }}
        transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.65 }}
        className={`flex h-[38px] items-center overflow-hidden rounded-full border transition-colors ${shellColors}`}
      >
        <button
          type="button"
          onClick={() => {
            if (!open) setOpen(true);
            else inputRef.current?.focus();
          }}
          aria-label={open ? 'Focus search field' : 'Open search'}
          className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center"
        >
          <motion.span
            animate={{ x: open ? 2 : 0 }}
            transition={STATE_SNAP}
            className="inline-flex"
          >
            <Search className="h-3.5 w-3.5" />
          </motion.span>
        </button>

        <AnimatePresence>
          {open && (
            <motion.div
              initial={{ opacity: 0, x: -6 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -6 }}
              transition={STATE_SNAP}
              className="flex min-w-0 flex-1 items-center pr-2"
            >
              <input
                ref={inputRef}
                type="text"
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    onChange('');
                    setOpen(false);
                  } else if (e.key === 'Enter' && onSubmitFirst) {
                    e.preventDefault();
                    onSubmitFirst();
                    setOpen(false);
                  }
                }}
                placeholder={placeholder}
                className={`w-full min-w-0 bg-transparent text-xs outline-none ${
                  tone === 'dark' ? 'placeholder:text-[#A89F92]' : 'placeholder:text-[#8E8577]'
                }`}
              />
              <button
                type="button"
                aria-label="Close search"
                onClick={() => {
                  onChange('');
                  setOpen(false);
                }}
                className="ml-1 inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full opacity-70 hover:opacity-100"
              >
                <X className="h-3 w-3" />
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      <AnimatePresence>
        {open && results && (
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 4 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 4 }}
            transition={STATE_SNAP}
            style={{ transformOrigin: 'top right' }}
            className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-xl border border-[#F5F1E8]/18 bg-[#11100E] p-1.5 shadow-2xl"
          >
            {results}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * 9. Liquid heart — fills like a glass, sloshes horizontally, then settles calm.
 */
export function LiquidHeartButton({
  active,
  onToggle,
  count,
  label,
  tone = 'dark',
}: {
  active: boolean;
  onToggle: () => void;
  count?: number;
  label?: string;
  tone?: 'dark' | 'light';
}) {
  const clipId = `lh-clip-${useId().replace(/:/g, '')}`;
  const [sloshKey, setSloshKey] = useState(0);

  const handleClick = () => {
    setSloshKey((k) => k + 1);
    onToggle();
  };

  return (
    <motion.button
      type="button"
      aria-pressed={active}
      onClick={handleClick}
      whileTap={{ scale: 0.9 }}
      animate={{
        scale: sloshKey > 0 && active ? [1, 1.16, 0.96, 1] : 1,
        rotate: sloshKey > 0 && active ? [0, -7, 6, -3, 0] : 0,
      }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className={`inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
        active
          ? 'border-[#D95F24]/70 bg-[#D95F24]/14 text-[#D95F24]'
          : tone === 'dark'
          ? 'border-[#F5F1E8]/20 bg-transparent text-[#EAE2D3] hover:border-[#D95F24]/60'
          : 'border-[#DDD4C2] bg-[#F5F1E8] text-[#5E574C] hover:border-[#D95F24] hover:text-[#11100E]'
      }`}
    >
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px] overflow-visible" aria-hidden="true">
        <defs>
          <clipPath id={clipId}>
            <path d="M12 20.6s-7.4-4.7-9.5-9C.9 8.2 2.8 4.4 6.6 4.1c2-.1 3.7.9 5.4 2.8 1.7-1.9 3.4-2.9 5.4-2.8 3.8.3 5.7 4.1 4.1 7.5-2.1 4.3-9.5 9-9.5 9z" />
          </clipPath>
        </defs>

        {/* Rising liquid wave clipped inside the heart */}
        <g clipPath={`url(#${clipId})`}>
          <motion.g
            initial={false}
            animate={{
              y: active ? 2 : 24,
              x: sloshKey > 0 ? (active ? [-14, 4, -6, 0] : [0, -8]) : 0,
            }}
            transition={{
              y: { duration: active ? 0.62 : 0.34, ease: [0.22, 1, 0.36, 1] },
              x: { duration: 0.9, ease: 'easeOut' },
            }}
          >
            <path
              d="M -24 4 Q -18 0 -12 4 T 0 4 T 12 4 T 24 4 T 36 4 T 48 4 L 48 28 L -24 28 Z"
              fill="#D95F24"
            />
          </motion.g>
        </g>

        {/* Crisp heart stroke */}
        <path
          d="M12 20.6s-7.4-4.7-9.5-9C.9 8.2 2.8 4.4 6.6 4.1c2-.1 3.7.9 5.4 2.8 1.7-1.9 3.4-2.9 5.4-2.8 3.8.3 5.7 4.1 4.1 7.5-2.1 4.3-9.5 9-9.5 9z"
          fill="none"
          stroke={active ? '#D95F24' : 'currentColor'}
          strokeWidth="1.65"
          strokeLinejoin="round"
        />
      </svg>

      {typeof count === 'number' && <span className="font-mono tabular-nums">{count}</span>}
      {label && <span>{label}</span>}
    </motion.button>
  );
}
