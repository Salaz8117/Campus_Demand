import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Menu, X } from 'lucide-react';
import { BRAND, CAPTION, CTA, DEFINITION, MARKS, NAV, PITCH } from '../content';
import type { AnchorKey, TickData } from '../gl/engine';

/** Minimal dithered sun-dish emblem matching the bottle-green & lime print aesthetic. */
export function Glyph({ size = 20, dark = false }: { size?: number; dark?: boolean }) {
  const outer = dark ? '#175236' : '#e9e3d0';
  const accent = dark ? '#0d3523' : '#d7f264';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle cx="12" cy="12" r="9.5" stroke={outer} strokeWidth="1.25" strokeOpacity="0.85" />
      <circle cx="12" cy="12" r="5" fill={accent} />
      <circle cx="12" cy="3.5" r="1.2" fill={accent} />
      <circle cx="19.5" cy="12" r="1.2" fill={outer} />
      <circle cx="12" cy="20.5" r="1.2" fill={outer} />
      <circle cx="4.5" cy="12" r="1.2" fill={outer} />
    </svg>
  );
}

/** Cursor-origin sun-lime blooming cream pill button. */
export function Primary({
  children,
  onClick,
  variant = 'sun',
  className = '',
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: 'sun' | 'ink';
  className?: string;
}) {
  const handleMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty('--mx', `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty('--my', `${e.clientY - r.top}px`);
  };
  return (
    <button
      type="button"
      onClick={onClick}
      onPointerMove={handleMove}
      className={`${variant === 'sun' ? 'btn-sun' : 'btn-ink'} inline-flex cursor-pointer items-center gap-2.5 rounded-full px-5 py-2.5 text-[13.5px] font-medium tracking-[-0.005em] ${className}`}
    >
      <span>{children}</span>
      <ArrowRight className="arrow h-3.5 w-3.5" aria-hidden="true" />
    </button>
  );
}

export function HeroNav({
  onLaunch,
  scrolled,
}: {
  onLaunch: () => void;
  scrolled: boolean;
}) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header
      className={`fixed inset-x-0 top-0 z-40 transition-all duration-300 ${
        scrolled
          ? 'border-b border-[#e9e3d0]/18 bg-[#0d3523]/92 backdrop-blur-md'
          : 'bg-transparent'
      }`}
    >
      <div className="mx-auto flex h-[62px] max-w-[1440px] items-center justify-between px-5 md:h-[76px] md:px-10">
        <a
          href="#top"
          className="inline-flex items-center gap-2.5 text-[#e9e3d0] transition-opacity hover:opacity-90"
        >
          <Glyph size={20} />
          <span className="font-display text-[19px] font-normal tracking-[-0.02em]">
            {BRAND}
          </span>
        </a>

        <nav className="hidden items-center gap-8 md:flex" aria-label="Primary">
          {NAV.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="navlink text-[13px] font-medium text-[#e9e3d0]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onLaunch}
            className="hidden cursor-pointer items-center gap-2 rounded-full border border-[#e9e3d0]/30 bg-[#0d3523]/40 px-4 py-1.5 text-[12.5px] font-medium text-[#e9e3d0] backdrop-blur-sm transition hover:border-[#d7f264]/70 hover:bg-[#d7f264] hover:text-[#0d3523] md:inline-flex"
          >
            <span className="pulse h-1.5 w-1.5 rounded-full bg-[#d7f264]" />
            <span>Open Lab</span>
          </button>

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-[#e9e3d0]/28 text-[#e9e3d0] md:hidden"
            aria-label={menuOpen ? 'Close navigation' : 'Open navigation'}
          >
            {menuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="border-t border-[#e9e3d0]/18 bg-[#0d3523] px-5 pb-6 pt-4 md:hidden">
          <div className="flex flex-col gap-3">
            {NAV.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="border-b border-[#e9e3d0]/12 py-2.5 text-[15px] text-[#e9e3d0]"
              >
                {item.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onLaunch();
              }}
              className="mt-2 inline-flex cursor-pointer items-center justify-center gap-2 rounded-full bg-[#d7f264] px-5 py-2.5 text-[13.5px] font-semibold text-[#0d3523]"
            >
              <span>{CTA.primary}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
}

/** Upper-left museum dictionary specimen note. */
export function Definition() {
  return (
    <div
      className="rise pointer-events-none hidden max-w-[240px] text-[#e9e3d0] md:block"
      style={{ transitionDelay: '0.32s' }}
    >
      <div className="flex items-baseline gap-2 font-mono text-[10.5px] uppercase tracking-[0.09em] text-[#e9e3d0]/72">
        <span className="font-display text-[15px] lowercase tracking-normal text-[#e9e3d0]">
          {DEFINITION.word}
        </span>
        <span className="italic text-[#d7f264]">{DEFINITION.kind}</span>
      </div>
      <p className="mt-2 text-[12.5px] leading-[1.52] text-[#e9e3d0]/76">{DEFINITION.text}</p>
    </div>
  );
}

/** Bottom-left pitch and dual action bar. */
export function Pitch({
  onLaunch,
  compact = false,
}: {
  onLaunch: () => void;
  compact?: boolean;
}) {
  return (
    <div
      className={`rise pointer-events-auto flex flex-col ${
        compact ? 'items-center text-center' : 'max-w-[390px] items-start text-left'
      }`}
      style={{ transitionDelay: '0.42s' }}
    >
      <p className="text-[13.5px] leading-[1.55] text-[#e9e3d0]/84 md:text-[14.5px]">{PITCH}</p>
      <div className={`mt-5 flex flex-wrap items-center gap-4 ${compact ? 'justify-center' : ''}`}>
        <Primary onClick={onLaunch} variant="sun">
          {CTA.primary}
        </Primary>
        <a
          href="#how-it-works"
          className="navlink text-[13px] font-medium text-[#e9e3d0]"
        >
          {CTA.secondary}
        </a>
      </div>
    </div>
  );
}

/** Imperatively-updated SVG leader-line specimen callouts pinned to 3D sculpture anchors. */
export function Marks({
  register,
  values,
}: {
  register: (fn: (tick: TickData) => void) => void;
  values: Record<string, string>;
}) {
  const groupRefs = useRef<(SVGGElement | null)[]>([]);
  const dotRefs = useRef<(SVGCircleElement | null)[]>([]);
  const lineRefs = useRef<(SVGPolylineElement | null)[]>([]);
  const labelRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    register((tick) => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      if (vw < 760) return;

      MARKS.forEach((mark, idx) => {
        const proj = tick.anchors[mark.anchor as AnchorKey];
        if (!proj) return;
        const g = groupRefs.current[idx];
        const dot = dotRefs.current[idx];
        const line = lineRefs.current[idx];
        const label = labelRefs.current[idx];
        if (!g || !dot || !line || !label) return;

        const opacity = proj.front ? String(Math.max(0, 1 - tick.intro * 1.4)) : '0.18';
        g.style.opacity = opacity;
        label.style.opacity = opacity;

        const dir = mark.side === 'right' ? 1 : -1;
        const elbowX = proj.x + dir * (mark.anchor === 'bowl' ? 92 : 76);
        const elbowY = proj.y + (mark.anchor === 'cloche' ? -24 : mark.anchor === 'bowl' ? 28 : -10);
        const endX = elbowX + dir * 56;
        const safeEndX = Math.max(24, Math.min(vw - 24, endX));
        const safeElbowY = Math.max(96, Math.min(vh - 120, elbowY));

        dot.setAttribute('cx', proj.x.toFixed(1));
        dot.setAttribute('cy', proj.y.toFixed(1));
        line.setAttribute(
          'points',
          `${proj.x.toFixed(1)},${proj.y.toFixed(1)} ${elbowX.toFixed(1)},${safeElbowY.toFixed(1)} ${safeEndX.toFixed(1)},${safeElbowY.toFixed(1)}`
        );

        label.style.top = `${safeElbowY - 12}px`;
        if (mark.side === 'right') {
          label.style.left = `${safeEndX + 10}px`;
          label.style.right = 'auto';
          label.style.textAlign = 'left';
        } else {
          label.style.right = `${vw - safeEndX + 10}px`;
          label.style.left = 'auto';
          label.style.textAlign = 'right';
        }
      });
    });
  }, [register]);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 hidden overflow-hidden md:block" aria-hidden="true">
      <svg className="h-full w-full">
        {MARKS.map((mark, idx) => (
          <g
            key={mark.key}
            ref={(el) => {
              groupRefs.current[idx] = el;
            }}
            className="mark-line"
            style={{ opacity: 0 }}
          >
            <polyline
              ref={(el) => {
                lineRefs.current[idx] = el;
              }}
              fill="none"
              stroke="#e9e3d0"
              strokeOpacity="0.45"
              strokeWidth="1"
            />
            <circle
              ref={(el) => {
                dotRefs.current[idx] = el;
              }}
              r="3.2"
              fill="#d7f264"
              stroke="#0d3523"
              strokeWidth="1"
            />
          </g>
        ))}
      </svg>

      {MARKS.map((mark, idx) => (
        <div
          key={mark.key}
          ref={(el) => {
            labelRefs.current[idx] = el;
          }}
          className="mark-line absolute"
          style={{ opacity: 0 }}
        >
          <div className="font-mono text-[11px] font-medium tabular-nums text-[#d7f264]">
            {values[mark.key] || mark.fallbackValue}
          </div>
          <div className="mt-0.5 font-mono text-[9.5px] uppercase tracking-[0.09em] text-[#e9e3d0]/70">
            {mark.label}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Bottom-right compass dial + Fig. 1 specimen caption updated imperatively from WebGL tick. */
export function Dial({
  register,
  onReplay,
}: {
  register: (fn: (tick: TickData) => void) => void;
  onReplay: () => void;
}) {
  const needleRef = useRef<SVGGElement | null>(null);
  const angleRef = useRef<HTMLSpanElement | null>(null);
  const modeRef = useRef<HTMLSpanElement | null>(null);

  useEffect(() => {
    register((tick) => {
      if (needleRef.current) {
        needleRef.current.setAttribute('transform', `rotate(${tick.yawDeg} 30 30)`);
      }
      if (angleRef.current) {
        const sign = tick.yawDeg >= 0 ? '+' : '';
        angleRef.current.textContent = `${sign}${tick.yawDeg}°`;
      }
      if (modeRef.current) {
        modeRef.current.textContent = tick.following ? 'Following you' : 'Tracking campus';
      }
    });
  }, [register]);

  const ticks = Array.from({ length: 36 }, (_, i) => i * 10);

  return (
    <div
      className="rise pointer-events-auto hidden items-end gap-4 text-right text-[#e9e3d0] md:flex"
      style={{ transitionDelay: '0.52s' }}
    >
      <div>
        <div className="font-mono text-[10px] uppercase tracking-[0.09em] text-[#d7f264]">
          <span ref={modeRef}>Tracking campus</span> ·{' '}
          <span ref={angleRef} className="tabular-nums">
            +12°
          </span>
        </div>
        <div className="mt-1 font-display text-[15px] italic text-[#e9e3d0]">
          {CAPTION.fig} — {CAPTION.title}
        </div>
        <button
          type="button"
          onClick={onReplay}
          className="mt-1 cursor-pointer font-mono text-[9.5px] uppercase tracking-[0.09em] text-[#e9e3d0]/60 transition hover:text-[#d7f264]"
        >
          {CAPTION.credit} · Press R to replay
        </button>
      </div>

      <svg width="60" height="60" viewBox="0 0 60 60" className="shrink-0" aria-hidden="true">
        <circle cx="30" cy="30" r="27" fill="none" stroke="#e9e3d0" strokeOpacity="0.24" strokeWidth="1" />
        {ticks.map((deg) => {
          const major = deg % 90 === 0;
          const r0 = major ? 21 : 24;
          const rad = (deg * Math.PI) / 180;
          return (
            <line
              key={deg}
              x1={30 + Math.sin(rad) * r0}
              y1={30 - Math.cos(rad) * r0}
              x2={30 + Math.sin(rad) * 27}
              y2={30 - Math.cos(rad) * 27}
              stroke="#e9e3d0"
              strokeOpacity={major ? 0.65 : 0.25}
              strokeWidth={major ? 1.2 : 0.8}
            />
          );
        })}
        <g ref={needleRef}>
          <line x1="30" y1="30" x2="30" y2="10" stroke="#d7f264" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="30" cy="10" r="2" fill="#d7f264" />
        </g>
        <circle cx="30" cy="30" r="2.2" fill="#e9e3d0" />
      </svg>
    </div>
  );
}
