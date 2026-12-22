import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowRight, Flame, MapPin, MessageSquareText, Wallet } from 'lucide-react';
import { useLab } from '../../context/LabContext';
import { formatINR, gapFor, MEALS, ZONES } from '../../lib/domain';
import type { MealType, ZoneType } from '../../types/cml';
import { GlideTabBar } from '../ui/MotionPrimitives';
import { NumberOdometer } from '../ui/CraftInteractions';

type HeatmapLens = 'signals' | 'gaps' | 'budget';

interface ZoneMeta {
  zone: ZoneType;
  code: string;
  shortName: string;
  x: number;
  y: number;
  rx: number;
  ry: number;
  tag: string;
}

const DIT_ZONE_LAYOUT: ZoneMeta[] = [
  {
    zone: 'Hostel Zone A',
    code: 'ZA',
    shortName: 'Hostel A',
    x: 132,
    y: 112,
    rx: 74,
    ry: 50,
    tag: 'North Residences',
  },
  {
    zone: 'Hostel Zone B',
    code: 'ZB',
    shortName: 'Hostel B',
    x: 424,
    y: 106,
    rx: 72,
    ry: 48,
    tag: 'East Residences',
  },
  {
    zone: 'Library Zone',
    code: 'LZ',
    shortName: 'Library',
    x: 158,
    y: 256,
    rx: 68,
    ry: 44,
    tag: 'Central Quiet Core',
  },
  {
    zone: 'Academic Block',
    code: 'AB',
    shortName: 'Academic',
    x: 342,
    y: 224,
    rx: 82,
    ry: 54,
    tag: 'Vedanta & Labs',
  },
  {
    zone: 'Main Gate',
    code: 'MG',
    shortName: 'Main Gate',
    x: 468,
    y: 294,
    rx: 66,
    ry: 40,
    tag: 'DIT Road Plaza',
  },
];

function heatColor(ratio: number, lens: HeatmapLens): string {
  const clamped = Math.max(0, Math.min(1, ratio));
  if (lens === 'budget') {
    // Brass-gold gradient for spending ceiling
    if (clamped > 0.72) return '#C9A468';
    if (clamped > 0.42) return '#A98448';
    return '#6E5A38';
  }
  if (lens === 'gaps') {
    // Alert crimson-terracotta for unmet gaps
    if (clamped > 0.7) return '#C83E2B';
    if (clamped > 0.4) return '#D95F24';
    return '#9A6340';
  }
  // Thermal ember gradient for signal intensity
  if (clamped > 0.72) return '#E05A1E';
  if (clamped > 0.42) return '#D97B29';
  return '#7D6A4E';
}

export function CampusZoneHeatmap({
  compact = false,
  onSelectAction,
  actionLabel,
}: {
  compact?: boolean;
  onSelectAction?: (zone: ZoneType) => void;
  actionLabel?: string;
}) {
  const { db, clusters, pilotFeedback, role, go } = useLab();
  const [mealFilter, setMealFilter] = useState<'All' | MealType>('All');
  const [lens, setLens] = useState<HeatmapLens>('signals');
  const [selectedZone, setSelectedZone] = useState<ZoneType>('Hostel Zone A');

  const zoneStats = useMemo(() => {
    const map = new Map<
      ZoneType,
      {
        signals: number;
        unmatched: number;
        priceGap: number;
        served: number;
        avgBudget: number;
        topDish: string;
        peakMeal: string;
        feedbackCount: number;
        interestSum: number;
      }
    >();

    for (const z of ZONES) {
      const subs = db.submissions.filter(
        (s) => s.zone === z && (mealFilter === 'All' || s.meal === mealFilter)
      );
      const zClusters = clusters.filter(
        (c) => c.zone === z && (mealFilter === 'All' || c.meal === mealFilter)
      );

      let unmatched = 0;
      let priceGap = 0;
      let served = 0;
      for (const c of zClusters) {
        const st = gapFor(c, db.menu).status;
        if (st === 'unmatched') unmatched += 1;
        else if (st === 'price') priceGap += 1;
        else served += 1;
      }

      const avgBudget = subs.length
        ? Math.round(subs.reduce((acc, s) => acc + s.max, 0) / subs.length)
        : 0;

      const sortedClusters = [...zClusters].sort((a, b) => b.interest - a.interest);
      const topDish = sortedClusters[0]?.food || 'No signals for filter';

      const mealCounts = new Map<string, number>();
      subs.forEach((s) => mealCounts.set(s.meal, (mealCounts.get(s.meal) || 0) + 1));
      let peakMeal = '—';
      let peakCount = 0;
      mealCounts.forEach((cnt, m) => {
        if (cnt > peakCount) {
          peakCount = cnt;
          peakMeal = m;
        }
      });

      const feedbackCount = pilotFeedback.filter((f) => f.zone === z).length;
      const interestSum = zClusters.reduce((acc, c) => acc + c.interest, 0);

      map.set(z, {
        signals: subs.length,
        unmatched,
        priceGap,
        served,
        avgBudget,
        topDish,
        peakMeal,
        feedbackCount,
        interestSum,
      });
    }

    return map;
  }, [clusters, db.menu, db.submissions, mealFilter, pilotFeedback]);

  const maxMetric = useMemo(() => {
    let maxVal = 1;
    ZONES.forEach((z) => {
      const st = zoneStats.get(z);
      if (!st) return;
      const val =
        lens === 'signals'
          ? st.signals
          : lens === 'gaps'
          ? st.unmatched + st.priceGap
          : st.avgBudget;
      if (val > maxVal) maxVal = val;
    });
    return maxVal;
  }, [lens, zoneStats]);

  const activeStats = zoneStats.get(selectedZone)!;
  const activeMeta = DIT_ZONE_LAYOUT.find((m) => m.zone === selectedZone) || DIT_ZONE_LAYOUT[0];

  const metricForZone = (z: ZoneType) => {
    const st = zoneStats.get(z)!;
    if (lens === 'signals') return st.signals;
    if (lens === 'gaps') return st.unmatched + st.priceGap;
    return st.avgBudget;
  };

  const handleAction = () => {
    if (onSelectAction) {
      onSelectAction(selectedZone);
      return;
    }
    if (role === 'restaurant') go('opps');
    else if (role === 'student') go('submit');
    else go('evidence');
  };

  const ctaText =
    actionLabel ||
    (role === 'restaurant'
      ? 'Review zone opportunities'
      : role === 'student'
      ? 'Add demand for this zone'
      : 'Open evidence register');

  return (
    <div className="rounded-2xl border border-[var(--cml-line)] bg-[var(--cml-surface)] p-4 sm:p-6 transition-colors duration-300">
      {/* Header + controls */}
      <div className="flex flex-col gap-4 border-b border-[var(--cml-line)] pb-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.12em] text-[var(--cml-accent)]">
            <MapPin className="h-3.5 w-3.5" />
            <span>DIT University · Live Zone Demand Map</span>
          </div>
          <h3 className="mt-1 font-display text-xl font-normal text-[var(--cml-ink)] sm:text-2xl">
            Campus demand heatmap
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="max-w-full overflow-x-auto pb-0.5">
            <GlideTabBar
              options={[
                { id: 'signals' as HeatmapLens, label: 'Intensity' },
                { id: 'gaps' as HeatmapLens, label: 'Unmet gaps' },
                { id: 'budget' as HeatmapLens, label: 'Avg budget' },
              ]}
              activeId={lens}
              onSelect={setLens}
              containerClassName="border border-[var(--cml-line)] bg-[var(--cml-bg-alt)] p-0.5 rounded-full"
              pillClassName="bg-[var(--cml-accent)] rounded-full"
              activeTextClassName="text-[#FAF8F3]"
              inactiveTextClassName="text-[var(--cml-muted)] hover:text-[var(--cml-ink)]"
              buttonClassName="px-3 py-1.5 text-[11px] font-medium rounded-full"
            />
          </div>

          <select
            aria-label="Filter heatmap by meal period"
            value={mealFilter}
            onChange={(e) => setMealFilter(e.target.value as 'All' | MealType)}
            className="min-h-[38px] rounded-full border border-[var(--cml-line-strong)] bg-[var(--cml-bg)] px-3.5 py-1.5 text-xs font-medium text-[var(--cml-ink)] outline-none focus:border-[var(--cml-accent)]"
          >
            <option value="All">All meals</option>
            {MEALS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main layout: architectural map + active zone inspector */}
      <div className={`mt-5 grid grid-cols-1 gap-5 ${compact ? 'lg:grid-cols-12' : 'xl:grid-cols-12'}`}>
        {/* Interactive Vector Campus Heatmap */}
        <div
          className={`relative overflow-hidden rounded-xl border border-[var(--cml-line)] bg-[var(--cml-bg-alt)] ${
            compact ? 'lg:col-span-7' : 'xl:col-span-7'
          }`}
        >
          <svg
            viewBox="0 0 580 356"
            className="block h-full w-full select-none"
            role="img"
            aria-label="Interactive DIT University campus zone demand heatmap"
          >
            <defs>
              {DIT_ZONE_LAYOUT.map((m) => {
                const val = metricForZone(m.zone);
                const ratio = maxMetric > 0 ? val / maxMetric : 0;
                const col = heatColor(ratio, lens);
                return (
                  <radialGradient key={`grad-${m.code}`} id={`heat-${m.code}`}>
                    <stop offset="0%" stopColor={col} stopOpacity={val > 0 ? 0.56 + ratio * 0.28 : 0.08} />
                    <stop offset="58%" stopColor={col} stopOpacity={val > 0 ? 0.22 + ratio * 0.16 : 0.03} />
                    <stop offset="100%" stopColor={col} stopOpacity="0" />
                  </radialGradient>
                );
              })}
            </defs>

            {/* Architectural grid lines */}
            {[60, 120, 180, 240, 300].map((y) => (
              <line
                key={`gy-${y}`}
                x1={0}
                y1={y}
                x2={580}
                y2={y}
                stroke="var(--cml-line)"
                strokeWidth={0.6}
                strokeDasharray="3 7"
              />
            ))}
            {[100, 200, 300, 400, 500].map((x) => (
              <line
                key={`gx-${x}`}
                x1={x}
                y1={0}
                x2={x}
                y2={356}
                stroke="var(--cml-line)"
                strokeWidth={0.6}
                strokeDasharray="3 7"
              />
            ))}

            {/* Illustrative campus roads */}
            <path
              d="M 28 190 Q 190 156, 330 198 T 558 292"
              fill="none"
              stroke="var(--cml-line-strong)"
              strokeWidth={10}
              strokeLinecap="round"
              opacity={0.45}
            />
            <path
              d="M 132 112 L 222 178 L 342 224 L 424 106"
              fill="none"
              stroke="var(--cml-line-strong)"
              strokeWidth={1.6}
              strokeDasharray="5 5"
              opacity={0.7}
            />
            <path
              d="M 158 256 L 342 224 L 468 294"
              fill="none"
              stroke="var(--cml-line-strong)"
              strokeWidth={1.6}
              strokeDasharray="5 5"
              opacity={0.7}
            />

            {/* Road caption */}
            <text
              x={28}
              y={334}
              fill="var(--cml-muted)"
              fontSize="8.5"
              fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
              letterSpacing="0.1em"
              opacity={0.78}
            >
              SCHEMATIC CAMPUS LAYOUT · MUSSOORIE DIVERSION RD
            </text>

            {/* Zone heat plumes + interactive target rings */}
            {DIT_ZONE_LAYOUT.map((m) => {
              const st = zoneStats.get(m.zone)!;
              const val = metricForZone(m.zone);
              const ratio = maxMetric > 0 ? val / maxMetric : 0;
              const isSelected = selectedZone === m.zone;
              const col = heatColor(ratio, lens);

              const badgeValue =
                lens === 'signals'
                  ? `${st.signals}`
                  : lens === 'gaps'
                  ? `${st.unmatched + st.priceGap}`
                  : st.avgBudget > 0
                  ? `₹${st.avgBudget}`
                  : '—';

              return (
                <g
                  key={m.zone}
                  role="button"
                  tabIndex={0}
                  aria-label={`${m.zone}: ${badgeValue}`}
                  className="cursor-pointer outline-none"
                  onClick={() => setSelectedZone(m.zone)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedZone(m.zone);
                    }
                  }}
                >
                  {/* Thermal plume */}
                  <motion.ellipse
                    cx={m.x}
                    cy={m.y}
                    rx={m.rx * (0.95 + ratio * 0.36)}
                    ry={m.ry * (0.95 + ratio * 0.36)}
                    fill={`url(#heat-${m.code})`}
                    initial={false}
                    animate={{
                      scale: isSelected ? 1.08 : 1,
                    }}
                    style={{ transformOrigin: `${m.x}px ${m.y}px` }}
                    transition={{ type: 'spring', stiffness: 220, damping: 24 }}
                  />

                  {/* Architectural footprint */}
                  <motion.rect
                    x={m.x - 32}
                    y={m.y - 21}
                    width={64}
                    height={42}
                    rx={8}
                    fill="var(--cml-surface)"
                    stroke={isSelected ? col : 'var(--cml-line-strong)'}
                    strokeWidth={isSelected ? 2.2 : 1.1}
                    initial={false}
                    animate={{
                      scale: isSelected ? 1.05 : 1,
                    }}
                    style={{ transformOrigin: `${m.x}px ${m.y}px` }}
                    transition={{ type: 'spring', stiffness: 280, damping: 24 }}
                  />

                  {/* Value inside node */}
                  <text
                    x={m.x}
                    y={m.y + 4}
                    textAnchor="middle"
                    fill="var(--cml-ink)"
                    fontSize="13.5"
                    fontWeight={600}
                    fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  >
                    {badgeValue}
                  </text>

                  {/* Zone label underneath */}
                  <text
                    x={m.x}
                    y={m.y + 36}
                    textAnchor="middle"
                    fill={isSelected ? 'var(--cml-ink)' : 'var(--cml-muted)'}
                    fontSize="10"
                    fontWeight={isSelected ? 600 : 500}
                    fontFamily="ui-sans-serif, system-ui, sans-serif"
                  >
                    {m.shortName}
                  </text>

                  {/* Live Firestore feedback indicator dot if present */}
                  {st.feedbackCount > 0 && (
                    <g>
                      <circle cx={m.x + 28} cy={m.y - 18} r={8} fill="#1e4d6b" />
                      <text
                        x={m.x + 28}
                        y={m.y - 14.5}
                        textAnchor="middle"
                        fill="#FAF8F3"
                        fontSize="8.5"
                        fontWeight={600}
                        fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                      >
                        {st.feedbackCount}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Thermal legend strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--cml-line)] bg-[var(--cml-surface)]/80 px-3.5 py-2 text-[10px] font-mono text-[var(--cml-muted)]">
            <div className="flex items-center gap-2">
              <span>Low</span>
              <span
                className="inline-block h-2 w-16 rounded-full"
                style={{
                  background:
                    lens === 'budget'
                      ? 'linear-gradient(90deg, #6E5A38, #C9A468)'
                      : lens === 'gaps'
                      ? 'linear-gradient(90deg, #9A6340, #C83E2B)'
                      : 'linear-gradient(90deg, #7D6A4E, #E05A1E)',
                }}
              />
              <span>Peak</span>
            </div>
            <span>Tap any zone to inspect</span>
          </div>
        </div>

        {/* Active Zone Inspector */}
        <div
          className={`flex flex-col justify-between rounded-xl border border-[var(--cml-line)] bg-[var(--cml-bg-alt)] p-4 sm:p-5 ${
            compact ? 'lg:col-span-5' : 'xl:col-span-5'
          }`}
        >
          <AnimatePresence mode="wait">
            <motion.div
              key={`${selectedZone}-${mealFilter}`}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.18 }}
              className="space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-[0.1em] text-[var(--cml-accent)]">
                    {activeMeta.code} · {activeMeta.tag}
                  </div>
                  <h4 className="mt-1 font-display text-2xl font-normal text-[var(--cml-ink)]">
                    {selectedZone}
                  </h4>
                </div>
                <span className="rounded-full border border-[var(--cml-line-strong)] bg-[var(--cml-surface)] px-2.5 py-1 font-mono text-[10.5px] font-medium text-[var(--cml-ink)]">
                  Peak: {activeStats.peakMeal}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-2.5">
                <div className="rounded-lg border border-[var(--cml-line)] bg-[var(--cml-surface)] p-3">
                  <div className="flex items-center gap-1 text-[10px] font-mono uppercase text-[var(--cml-muted)]">
                    <Flame className="h-3 w-3 text-[var(--cml-accent)]" />
                    Signals
                  </div>
                  <div className="mt-1 font-mono text-xl font-semibold text-[var(--cml-ink)]">
                    <NumberOdometer value={activeStats.signals} />
                  </div>
                </div>
                <div className="rounded-lg border border-[var(--cml-line)] bg-[var(--cml-surface)] p-3">
                  <div className="flex items-center gap-1 text-[10px] font-mono uppercase text-[var(--cml-muted)]">
                    <Wallet className="h-3 w-3 text-[var(--cml-gold)]" />
                    Avg max
                  </div>
                  <div className="mt-1 font-mono text-xl font-semibold text-[var(--cml-ink)]">
                    {activeStats.avgBudget > 0 ? (
                      <NumberOdometer value={activeStats.avgBudget} prefix="₹" />
                    ) : (
                      '—'
                    )}
                  </div>
                </div>
                <div className="rounded-lg border border-[var(--cml-line)] bg-[var(--cml-surface)] p-3">
                  <div className="flex items-center gap-1 text-[10px] font-mono uppercase text-[var(--cml-muted)]">
                    <MessageSquareText className="h-3 w-3 text-[#4B8DB2]" />
                    Real fb
                  </div>
                  <div className="mt-1 font-mono text-xl font-semibold text-[var(--cml-ink)]">
                    <NumberOdometer value={activeStats.feedbackCount} />
                  </div>
                </div>
              </div>

              <div className="rounded-lg border border-[var(--cml-line)] bg-[var(--cml-surface)] p-3.5">
                <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--cml-muted)]">
                  Top craving in zone
                </div>
                <div className="mt-1 text-sm font-medium text-[var(--cml-ink)]">
                  {activeStats.topDish}
                </div>
                <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] font-mono">
                  <span className="text-[#C83E2B]">
                    {activeStats.unmatched} unmatched
                  </span>
                  <span className="text-[var(--cml-gold)]">
                    {activeStats.priceGap} price gap
                  </span>
                  <span className="text-[var(--cml-muted)]">
                    {activeStats.served} served
                  </span>
                </div>
              </div>

              <p className="text-[11px] leading-relaxed text-[var(--cml-muted)]">
                Schematic map positioned around illustrative DIT University blocks. Demand signals combine synthetic seed data and your session entries; blue badges indicate real Firestore feedback notes.
              </p>
            </motion.div>
          </AnimatePresence>

          <button
            type="button"
            onClick={handleAction}
            className="mt-4 inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-[var(--cml-accent)] px-4 py-2.5 text-xs font-semibold text-[#FAF8F3] transition-colors hover:bg-[var(--cml-accent-hover)]"
          >
            <span>{ctaText}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Compact mobile zone pills for quick switching */}
      <div className="mt-4 flex items-center gap-1.5 overflow-x-auto pb-0.5 lg:hidden">
        {DIT_ZONE_LAYOUT.map((m) => {
          const active = selectedZone === m.zone;
          return (
            <button
              key={m.zone}
              type="button"
              onClick={() => setSelectedZone(m.zone)}
              className={`min-h-[36px] shrink-0 cursor-pointer rounded-full px-3 text-xs font-medium whitespace-nowrap transition-colors ${
                active
                  ? 'bg-[var(--cml-accent)] text-[#FAF8F3]'
                  : 'border border-[var(--cml-line)] bg-[var(--cml-bg-alt)] text-[var(--cml-muted)]'
              }`}
            >
              {m.shortName} · {formatINR(zoneStats.get(m.zone)?.avgBudget || 0).replace('₹0', '—')}
            </button>
          );
        })}
      </div>
    </div>
  );
}
