import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useInView,
  useMotionValue,
  useTransform,
} from 'framer-motion';
import { ChevronLeft, ChevronRight, MapPin, Trash2 } from 'lucide-react';
import { fuzzyMatches } from '../../lib/fuzzy';
import type { ZoneType } from '../../types/cml';

/**
 * 1. Number odometer — each digit rolls smoothly inside its own vertical reel.
 */
function OdometerDigit({ digit }: { digit: string }) {
  const numeric = Number(digit);
  if (Number.isNaN(numeric)) {
    return <span className="inline-block">{digit}</span>;
  }
  return (
    <span className="relative inline-block h-[1em] w-[0.62em] overflow-hidden align-bottom leading-[1em]">
      <motion.span
        initial={false}
        animate={{ y: `${-numeric * 10}%` }}
        transition={{ type: 'spring', stiffness: 280, damping: 28, mass: 0.7 }}
        className="flex flex-col leading-[1em]"
      >
        {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
          <span key={n} className="block h-[1em] text-center leading-[1em]">
            {n}
          </span>
        ))}
      </motion.span>
    </span>
  );
}

export function NumberOdometer({
  value,
  prefix = '',
  suffix = '',
  className = '',
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}) {
  const formatted = Math.max(0, Math.round(value)).toLocaleString('en-IN');
  const chars = formatted.split('');
  return (
    <span className={`inline-flex items-baseline font-mono tabular-nums ${className}`}>
      {prefix && <span className="mr-[0.06em]">{prefix}</span>}
      {chars.map((ch, idx) => (
        <OdometerDigit key={`pos-${chars.length - idx}-${ch === ',' ? 'c' : 'd'}`} digit={ch} />
      ))}
      {suffix && <span className="ml-[0.08em]">{suffix}</span>}
    </span>
  );
}

/**
 * 2. Text decode — letters scramble briefly and resolve left-to-right into the real headline.
 */
const DECODE_GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';

export function TextDecode({
  text,
  className = '',
  durationMs = 820,
}: {
  text: string;
  className?: string;
  durationMs?: number;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: false, amount: 'some' });
  const [display, setDisplay] = useState(text);

  useEffect(() => {
    if (!inView) return;
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      setDisplay(text);
      return;
    }

    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / durationMs);
      const revealedCount = Math.floor(progress * text.length);

      let out = '';
      for (let i = 0; i < text.length; i += 1) {
        const ch = text[i];
        if (ch === ' ' || ch === '.' || ch === '—' || ch === ',') {
          out += ch;
        } else if (i < revealedCount) {
          out += ch;
        } else {
          out += DECODE_GLYPHS[(i * 7 + Math.floor(now / 36)) % DECODE_GLYPHS.length];
        }
      }
      setDisplay(out);

      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(text);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [inView, text, durationMs]);

  return (
    <span ref={ref} className={className}>
      {display}
    </span>
  );
}

/**
 * 3. Checkmark draw — the circle closes first, then the tick draws itself.
 */
export function CheckmarkDraw({
  size = 22,
  color = '#D95F24',
  strokeWidth = 2.1,
  className = '',
}: {
  size?: number;
  color?: string;
  strokeWidth?: number;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <motion.circle
        cx="12"
        cy="12"
        r="9.5"
        stroke={color}
        strokeWidth={strokeWidth}
        initial={{ pathLength: 0, opacity: 0.4 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
      />
      <motion.path
        d="M7.5 12.3L10.6 15.4L16.7 8.9"
        stroke={color}
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{ duration: 0.28, delay: 0.28, ease: [0.22, 1, 0.36, 1] }}
      />
    </svg>
  );
}

/**
 * 4. Avatar fan out — overlapping stacked faces/initials fan apart smoothly on hover.
 */
export interface FanAvatarItem {
  id: string;
  initials: string;
  label: string;
  bg: string;
  fg: string;
  active?: boolean;
}

export function AvatarFan({
  items,
  onSelect,
}: {
  items: FanAvatarItem[];
  onSelect: (id: string) => void;
}) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      onPointerEnter={(e) => {
        if (e.pointerType !== 'touch') setHovered(true);
      }}
      onPointerLeave={(e) => {
        if (e.pointerType !== 'touch') setHovered(false);
      }}
      onFocus={() => setHovered(true)}
      onBlur={() => setHovered(false)}
      onClick={(e) => {
        if ((e.target as HTMLElement).closest('button')) return;
        setHovered((v) => !v);
      }}
      className="relative flex h-11 cursor-pointer items-center"
      aria-label="Stakeholder perspectives"
    >
      {items.map((item, idx) => {
        const mid = (items.length - 1) / 2;
        const offset = idx - mid;
        const x = hovered ? idx * 42 : idx * 20;
        const rotate = hovered ? offset * 5 : 0;
        const y = hovered ? -Math.abs(offset) * 1.5 : 0;

        return (
          <motion.button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            title={item.label}
            animate={{ x, y, rotate, scale: item.active ? 1.08 : 1 }}
            whileHover={{ y: -5, scale: 1.14, zIndex: 30 }}
            whileTap={{ scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 400, damping: 26 }}
            style={{
              backgroundColor: item.bg,
              color: item.fg,
              zIndex: item.active ? 20 : items.length - idx,
            }}
            className={`absolute left-0 top-0.5 flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border-2 text-[11px] font-bold shadow-md ${
              item.active ? 'border-[#D95F24]' : 'border-[#F5F1E8]'
            }`}
          >
            <span>{item.initials}</span>
          </motion.button>
        );
      })}
      <motion.span
        animate={{ opacity: hovered ? 0 : 1, x: items.length * 20 + 24 }}
        transition={{ duration: 0.16 }}
        className="pointer-events-none text-[11px] font-medium whitespace-nowrap text-[var(--cml-muted)]"
      >
        4 roles · tap or hover
      </motion.span>
    </div>
  );
}

/**
 * 5. Carousel depth — center card stays crisp & sharp; side cards shrink, shift, and blur.
 */
export interface DepthCardItem {
  id: string;
  eyebrow: string;
  title: string;
  body: string;
  footnote: string;
}

export function DepthCarousel({
  items,
  activeIndex,
  onChangeIndex,
  tone = 'light',
}: {
  items: DepthCardItem[];
  activeIndex: number;
  onChangeIndex: (idx: number) => void;
  tone?: 'light' | 'dark';
}) {
  const step = (delta: number) => {
    const next = (activeIndex + delta + items.length) % items.length;
    onChangeIndex(next);
  };

  return (
    <div className="relative w-full select-none">
      <div className="relative mx-auto flex h-[222px] w-full items-center justify-center overflow-hidden sm:h-[210px]">
        {items.map((item, idx) => {
          let offset = idx - activeIndex;
          if (offset > items.length / 2) offset -= items.length;
          if (offset < -items.length / 2) offset += items.length;

          const isCenter = offset === 0;
          const isSide = Math.abs(offset) === 1;

          if (Math.abs(offset) > 1) return null;

          const cardTone =
            tone === 'light'
              ? isCenter
                ? 'bg-white border-[#11100E]/16 text-[#11100E] shadow-lg'
                : 'bg-[#EAE2D3] border-[#11100E]/12 text-[#11100E]'
              : isCenter
              ? 'bg-[#1E1B17] border-[#D95F24]/50 text-[#F5F1E8] shadow-xl'
              : 'bg-[#181613] border-[#F5F1E8]/12 text-[#EAE2D3]';

          return (
            <motion.button
              key={item.id}
              type="button"
              onClick={() => onChangeIndex(idx)}
              initial={false}
              animate={{
                x: offset * 155,
                scale: isCenter ? 1 : 0.84,
                opacity: isCenter ? 1 : isSide ? 0.52 : 0,
                filter: isCenter ? 'blur(0px)' : 'blur(2.5px)',
                zIndex: isCenter ? 20 : 10,
              }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              className={`absolute w-[min(350px,86%)] cursor-pointer border p-4 text-left sm:p-5 ${cardTone}`}
            >
              <div className="font-mono text-[10px] uppercase tracking-[0.09em] text-[#D95F24]">
                {item.eyebrow}
              </div>
              <h3 className="mt-1.5 font-display text-lg font-normal leading-snug">
                {item.title}
              </h3>
              <p
                className={`mt-2 line-clamp-3 text-xs leading-relaxed ${
                  tone === 'light' ? 'text-[#5E574C]' : 'text-[#C9C1B4]'
                }`}
              >
                {item.body}
              </p>
              <p className="mt-2 text-[10.5px] italic opacity-70">{item.footnote}</p>
            </motion.button>
          );
        })}
      </div>

      <div className="mt-3 flex items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => step(-1)}
          aria-label="Previous card"
          className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-current/20 opacity-75 transition hover:opacity-100"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>
        <div className="flex items-center gap-2">
          {items.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onChangeIndex(idx)}
              aria-label={`Show ${item.title}`}
              className={`h-2 cursor-pointer rounded-full transition-all ${
                idx === activeIndex ? 'w-6 bg-[#D95F24]' : 'w-2 bg-current/25 hover:bg-current/50'
              }`}
            />
          ))}
        </div>
        <button
          type="button"
          onClick={() => step(1)}
          aria-label="Next card"
          className="inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-current/20 opacity-75 transition hover:opacity-100"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

/**
 * 6. Swipe actions — row slides horizontally and the action button stretches right behind it.
 *    Pairs with Delete collapse via AnimatePresence on the parent list!
 */
export function SwipeActionRow({
  children,
  onDelete,
  deleteLabel = 'Remove',
}: {
  children: React.ReactNode;
  onDelete: () => void;
  deleteLabel?: string;
}) {
  const x = useMotionValue(0);
  const actionWidth = useTransform(x, [-120, 0], [116, 0]);
  const actionScale = useTransform(x, [-110, -24, 0], [1, 0.85, 0.4]);

  return (
    <motion.div
      layout
      initial={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0, scale: 0.94, marginBottom: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="relative overflow-hidden rounded-xl border border-[var(--cml-line)] bg-[#9E2D2A]"
    >
      {/* Stretching action revealed behind row */}
      <motion.div
        style={{ width: actionWidth }}
        className="absolute inset-y-0 right-0 flex items-center justify-center overflow-hidden bg-[#9E2D2A]"
      >
        <motion.button
          type="button"
          style={{ scale: actionScale }}
          onClick={onDelete}
          className="flex cursor-pointer flex-col items-center justify-center gap-0.5 px-3 text-white"
        >
          <Trash2 className="h-4 w-4" />
          <span className="text-[10px] font-medium whitespace-nowrap">{deleteLabel}</span>
        </motion.button>
      </motion.div>

      {/* Foreground draggable surface */}
      <motion.div
        drag="x"
        dragConstraints={{ left: -112, right: 0 }}
        dragElastic={0.12}
        style={{ x }}
        className="relative z-10 flex items-center justify-between gap-3 bg-[var(--cml-surface)] px-4 py-3.5 cursor-grab active:cursor-grabbing"
      >
        <div className="min-w-0 flex-1">{children}</div>
        <button
          type="button"
          onClick={onDelete}
          aria-label={deleteLabel}
          className="flex shrink-0 cursor-pointer flex-col items-center gap-0.5 rounded-lg px-2 py-1 text-[var(--cml-status-red)] opacity-75 transition hover:bg-[var(--cml-danger-bg)] hover:opacity-100"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span className="text-[9.5px] font-medium leading-none">{deleteLabel}</span>
        </button>
      </motion.div>
    </motion.div>
  );
}

/**
 * 7. Type the street, pick it, and the rest of the address fills itself (campus presets).
 */
export interface CampusAddressPreset {
  street: string;
  zone: ZoneType;
  city: string;
  state: string;
  pin: string;
}

const CAMPUS_ADDRESS_PRESETS: CampusAddressPreset[] = [
  {
    street: 'Mussoorie Diversion Rd, Hostel Zone A',
    zone: 'Hostel Zone A',
    city: 'Dehradun',
    state: 'Uttarakhand',
    pin: '248009',
  },
  {
    street: 'Makkawala Link Rd, Hostel Zone B',
    zone: 'Hostel Zone B',
    city: 'Dehradun',
    state: 'Uttarakhand',
    pin: '248009',
  },
  {
    street: 'Kothal Gate Academic Ave, Vedanta Block',
    zone: 'Academic Block',
    city: 'Dehradun',
    state: 'Uttarakhand',
    pin: '248009',
  },
  {
    street: 'Main Campus Gate Plaza, DIT Road',
    zone: 'Main Gate',
    city: 'Dehradun',
    state: 'Uttarakhand',
    pin: '248009',
  },
  {
    street: 'Central Library Promenade, DIT Campus',
    zone: 'Library Zone',
    city: 'Dehradun',
    state: 'Uttarakhand',
    pin: '248009',
  },
  {
    street: 'Rajpur Rd Extension, Main Gate Side',
    zone: 'Main Gate',
    city: 'Dehradun',
    state: 'Uttarakhand',
    pin: '248001',
  },
];

export function AddressAutocomplete({
  street,
  onStreetChange,
  onPick,
}: {
  street: string;
  onStreetChange: (val: string) => void;
  onPick: (preset: CampusAddressPreset) => void;
}) {
  const [open, setOpen] = useState(false);

  const matches = useMemo(() => {
    if (!street.trim()) return CAMPUS_ADDRESS_PRESETS.slice(0, 4);
    return CAMPUS_ADDRESS_PRESETS.filter((p) =>
      fuzzyMatches(`${p.street} ${p.zone} ${p.city} ${p.pin}`, street)
    );
  }, [street]);

  return (
    <div className="relative">
      <div className="relative">
        <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#D95F24]" />
        <input
          type="text"
          value={street}
          onFocus={() => setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 160)}
          onChange={(e) => {
            onStreetChange(e.target.value);
            setOpen(true);
          }}
          placeholder="Type street (e.g. Mussoorie, Makkawala, Rajpur)…"
          className="w-full rounded-lg border border-[var(--cml-line)] bg-[var(--cml-bg)] py-2.5 pl-9 pr-3.5 text-sm text-[var(--cml-ink)] placeholder:text-[var(--cml-muted)]/60 outline-none focus:border-[var(--cml-accent)]"
        />
      </div>

      <AnimatePresence>
        {open && matches.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: -4, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98 }}
            transition={{ duration: 0.16 }}
            style={{ transformOrigin: 'top center' }}
            className="absolute inset-x-0 top-full z-30 mt-1.5 overflow-hidden rounded-xl border border-[var(--cml-line)] bg-[var(--cml-surface)] shadow-xl"
          >
            {matches.map((p) => (
              <button
                key={p.street}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  onPick(p);
                  setOpen(false);
                }}
                className="flex w-full cursor-pointer items-center justify-between gap-2 border-b border-[var(--cml-line)] px-3.5 py-2.5 text-left text-xs transition hover:bg-[var(--cml-surface-elevated)] last:border-b-0"
              >
                <span className="font-medium text-[var(--cml-ink)]">{p.street}</span>
                <span className="shrink-0 font-mono text-[10px] text-[var(--cml-muted)]">
                  {p.city} · {p.pin}
                </span>
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
