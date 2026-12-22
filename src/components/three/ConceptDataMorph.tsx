import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLab } from '../../context/LabContext';
import { formatINR, gapFor, scoreFor } from '../../lib/domain';
import type { DemandCluster, DemandScore, GapAssessment } from '../../types/cml';

interface NodeDatum {
  cluster: DemandCluster;
  score: DemandScore;
  gap: GapAssessment;
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  radius: number;
  color: string;
  ring: 'unmatched' | 'price' | 'served';
  shortLabel: string;
}

const CX = 300;
const CY = 200;

const RING_CONFIG = {
  unmatched: { r: 78, color: '#D95F24', label: 'UNMATCHED GAP' },
  price: { r: 126, color: '#C9A468', label: 'PRICE GAP' },
  served: { r: 168, color: '#F5F1E8', label: 'SERVED' },
} as const;

function shortenDish(food: string): string {
  const cleaned = food
    .replace(/\b(affordable|filling|budget|high-protein)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
  const base = cleaned || food;
  return base.length > 16 ? `${base.slice(0, 15).trim()}…` : base;
}

function seededOffset(index: number, seed: number): number {
  const v = Math.sin(index * 127.1 + seed * 311.7) * 43758.5453;
  return v - Math.floor(v);
}

/**
 * Interactive Demand-to-Opportunity Constellation for Chapter 03 (Concept).
 * Replaces the bare WebGL puck with a crisp vector/Framer Motion visualization
 * powered by live workspace clusters and transparent 0–100 priority scoring.
 */
export function ConceptDataMorph({ mode }: { mode: 'scattered' | 'structured' }) {
  const { clusters, db } = useLab();
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const nodes = useMemo<NodeDatum[]>(() => {
    const scored = clusters
      .map((cluster) => ({
        cluster,
        score: scoreFor(cluster, db.menu),
        gap: gapFor(cluster, db.menu),
      }))
      .sort((a, b) => b.score.D - a.score.D)
      .slice(0, 14);

    const groups: Record<'unmatched' | 'price' | 'served', typeof scored> = {
      unmatched: [],
      price: [],
      served: [],
    };
    for (const item of scored) {
      groups[item.gap.status].push(item);
    }

    const placed: NodeDatum[] = [];
    const ringOrder: Array<'unmatched' | 'price' | 'served'> = ['unmatched', 'price', 'served'];

    ringOrder.forEach((ringKey, ringIdx) => {
      const group = groups[ringKey];
      const cfg = RING_CONFIG[ringKey];
      const count = Math.max(1, group.length);

      group.forEach((item, idx) => {
        // Stagger angles cleanly around the full ellipse so labels stay readable
        const baseAngle = -Math.PI * 0.5 + (idx / count) * Math.PI * 2 + ringIdx * 0.52;
        const rx = cfg.r * 1.18;
        const ry = cfg.r * 0.86;
        const tx = CX + Math.cos(baseAngle) * rx;
        const ty = CY + Math.sin(baseAngle) * ry;

        // Deterministic organic scatter covering the full plate
        const globalIdx = placed.length;
        const sx = 68 + seededOffset(globalIdx, 1.3) * 464;
        const sy = 44 + seededOffset(globalIdx, 2.7) * 296;

        const normInterest = Math.min(1, item.cluster.interest / 45);
        const radius = 5.5 + normInterest * 4.5;

        placed.push({
          cluster: item.cluster,
          score: item.score,
          gap: item.gap,
          sx,
          sy,
          tx,
          ty,
          radius,
          color: cfg.color,
          ring: ringKey,
          shortLabel: shortenDish(item.cluster.food),
        });
      });
    });

    return placed;
  }, [clusters, db.menu]);

  const topNode = useMemo(() => {
    if (!nodes.length) return null;
    return nodes.reduce((best, cur) => (cur.score.D > best.score.D ? cur : best), nodes[0]);
  }, [nodes]);

  const activeNode = useMemo(() => {
    if (selectedKey) {
      return nodes.find((n) => n.cluster.key === selectedKey) ?? topNode;
    }
    return mode === 'structured' ? topNode : null;
  }, [selectedKey, nodes, topNode, mode]);

  const isStruct = mode === 'structured';

  const gapBadgeLabel = (status: GapAssessment['status']) =>
    status === 'unmatched' ? 'Unmatched' : status === 'price' ? 'Price gap' : 'Served';

  const counts = useMemo(
    () => ({
      unmatched: nodes.filter((n) => n.ring === 'unmatched').length,
      price: nodes.filter((n) => n.ring === 'price').length,
      served: nodes.filter((n) => n.ring === 'served').length,
    }),
    [nodes]
  );

  return (
    <div
      className="relative flex h-full w-full flex-col justify-between bg-[#181613] text-[#F5F1E8]"
      aria-label="Interactive demand clustering model"
    >
      {/* Subtle architectural background glow */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: isStruct
            ? 'radial-gradient(circle at 50% 48%, rgba(217,95,36,0.12) 0%, rgba(201,164,104,0.05) 36%, rgba(24,22,19,0) 70%)'
            : 'radial-gradient(circle at 50% 48%, rgba(245,241,232,0.04) 0%, rgba(24,22,19,0) 68%)',
          transition: 'background 500ms ease',
        }}
      />

      {/* Minimal top plate header */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-[#F5F1E8]/10 px-3.5 py-2 sm:px-4 sm:py-2.5">
        <div className="flex items-center gap-2 font-mono text-[9.5px] uppercase tracking-[0.12em] text-[#C9C1B4] sm:text-[10px] sm:tracking-[0.14em]">
          <span
            className="inline-block h-1.5 w-1.5 rounded-full transition-colors duration-300"
            style={{ backgroundColor: isStruct ? '#D95F24' : '#736B5E' }}
          />
          {isStruct ? '02 · Opportunity Graph' : '01 · Raw Signal Field'}
        </div>
        <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-[#8E8679] sm:text-[9.5px] sm:tracking-[0.1em]">
          {nodes.length} live clusters · seed
        </span>
      </div>

      {/* Main SVG constellation canvas */}
      <div className="relative min-h-0 flex-1 overflow-hidden">
        <svg
          viewBox="0 0 600 390"
          className="h-full w-full select-none"
          role="img"
          aria-label={
            isStruct
              ? 'Structured concentric demand rings showing unmatched gaps, price gaps, and served dishes converging into a central priority hub'
              : 'Scattered raw student food cravings without clustering or scoring'
          }
        >
          {/* Faint plate crosshair axes */}
          <line
            x1={CX}
            y1={20}
            x2={CX}
            y2={370}
            stroke="rgba(245,241,232,0.06)"
            strokeWidth={1}
            strokeDasharray="3 5"
          />
          <line
            x1={28}
            y1={CY}
            x2={572}
            y2={CY}
            stroke="rgba(245,241,232,0.06)"
            strokeWidth={1}
            strokeDasharray="3 5"
          />

          {/* Three concentric gap-status orbits */}
          {(['served', 'price', 'unmatched'] as const).map((ringKey) => {
            const cfg = RING_CONFIG[ringKey];
            const rx = cfg.r * 1.18;
            const ry = cfg.r * 0.86;
            const labelY = CY - ry + 1;
            return (
              <g key={ringKey}>
                <motion.ellipse
                  cx={CX}
                  cy={CY}
                  rx={rx}
                  ry={ry}
                  fill="none"
                  stroke={cfg.color}
                  strokeWidth={ringKey === 'unmatched' ? 1.1 : 0.85}
                  strokeDasharray={ringKey === 'served' ? '4 5' : undefined}
                  initial={false}
                  animate={{
                    opacity: isStruct ? (ringKey === 'served' ? 0.24 : 0.42) : 0.06,
                    scale: isStruct ? 1 : 0.92,
                  }}
                  style={{ transformOrigin: `${CX}px ${CY}px` }}
                  transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
                />
                <motion.text
                  x={CX}
                  y={labelY - 6}
                  textAnchor="middle"
                  fill={cfg.color}
                  fontSize="8.5"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  letterSpacing="0.16em"
                  initial={false}
                  animate={{ opacity: isStruct ? (ringKey === 'served' ? 0.5 : 0.82) : 0 }}
                  transition={{ duration: 0.4 }}
                >
                  {cfg.label}
                </motion.text>
              </g>
            );
          })}

          {/* Curved splines connecting each node to the central Priority Hub in structured mode */}
          {nodes.map((node) => {
            const isActive = activeNode?.cluster.key === node.cluster.key;
            const hasSelection = Boolean(selectedKey);
            const mx = (node.tx + CX) / 2 + (node.ty - CY) * 0.14;
            const my = (node.ty + CY) / 2 - (node.tx - CX) * 0.14;
            const d = `M ${node.tx.toFixed(1)} ${node.ty.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${CX} ${CY}`;

            return (
              <motion.path
                key={`link-${node.cluster.key}`}
                d={d}
                fill="none"
                stroke={isActive ? node.color : 'rgba(245,241,232,0.18)'}
                strokeWidth={isActive ? 1.6 : 0.75}
                initial={false}
                animate={{
                  pathLength: isStruct ? 1 : 0,
                  opacity: isStruct ? (isActive ? 0.95 : hasSelection ? 0.12 : 0.36) : 0,
                }}
                transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
              />
            );
          })}

          {/* Loose faint neighbor wisps in scattered mode */}
          {!isStruct &&
            nodes.slice(0, -1).map((node, i) => {
              if (i % 3 !== 0) return null;
              const next = nodes[i + 1];
              return (
                <motion.line
                  key={`scatter-line-${node.cluster.key}`}
                  x1={node.sx}
                  y1={node.sy}
                  x2={next.sx}
                  y2={next.sy}
                  stroke="rgba(245,241,232,0.09)"
                  strokeWidth={0.75}
                  strokeDasharray="2 5"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 0.7 }}
                  transition={{ duration: 0.4 }}
                />
              );
            })}

          {/* Central Priority Hub */}
          <g>
            <motion.circle
              cx={CX}
              cy={CY}
              r={36}
              fill={isStruct ? '#11100E' : 'rgba(17,16,14,0.35)'}
              stroke={isStruct ? '#D95F24' : 'rgba(245,241,232,0.2)'}
              strokeWidth={isStruct ? 1.4 : 1}
              strokeDasharray={isStruct ? undefined : '4 4'}
              initial={false}
              animate={{
                scale: isStruct ? 1 : 0.86,
                opacity: isStruct ? 1 : 0.45,
              }}
              style={{ transformOrigin: `${CX}px ${CY}px` }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            />
            {isStruct && activeNode ? (
              <g>
                <text
                  x={CX}
                  y={CY - 12}
                  textAnchor="middle"
                  fill="#A89F92"
                  fontSize="7.5"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  letterSpacing="0.14em"
                >
                  {selectedKey ? 'NODE SCORE' : 'TOP SCORE'}
                </text>
                <text
                  x={CX}
                  y={CY + 10}
                  textAnchor="middle"
                  fill="#F5F1E8"
                  fontSize="24"
                  fontWeight={500}
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                >
                  {activeNode.score.D}
                </text>
                <text
                  x={CX}
                  y={CY + 22}
                  textAnchor="middle"
                  fill={activeNode.color}
                  fontSize="7.5"
                  fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                  letterSpacing="0.1em"
                >
                  / 100
                </text>
              </g>
            ) : (
              <text
                x={CX}
                y={CY + 3}
                textAnchor="middle"
                fill="#8E8679"
                fontSize="8"
                fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace"
                letterSpacing="0.14em"
              >
                NO MODEL
              </text>
            )}
          </g>

          {/* Interactive demand cluster nodes */}
          {nodes.map((node) => {
            const x = isStruct ? node.tx : node.sx;
            const y = isStruct ? node.ty : node.sy;
            const isActive = activeNode?.cluster.key === node.cluster.key;
            const dimmed = Boolean(selectedKey) && !isActive;
            const labelAlign = x < CX - 24 ? 'end' : x > CX + 24 ? 'start' : 'middle';
            const labelX = x < CX - 24 ? -node.radius - 6 : x > CX + 24 ? node.radius + 6 : 0;
            const labelY = Math.abs(x - CX) <= 24 ? (y < CY ? -node.radius - 6 : node.radius + 11) : 3;

            return (
              <motion.g
                key={node.cluster.key}
                role="button"
                tabIndex={0}
                aria-label={`${node.cluster.food}, ${gapBadgeLabel(node.gap.status)}, score ${node.score.D} of 100`}
                className="cursor-pointer outline-none"
                initial={false}
                animate={{
                  x,
                  y,
                  opacity: dimmed ? 0.3 : 1,
                }}
                transition={{
                  type: 'spring',
                  stiffness: 190,
                  damping: 22,
                  mass: 0.75,
                }}
                onMouseEnter={() => setSelectedKey(node.cluster.key)}
                onMouseLeave={() => setSelectedKey(null)}
                onFocus={() => setSelectedKey(node.cluster.key)}
                onBlur={() => setSelectedKey(null)}
                onClick={() =>
                  setSelectedKey((prev) => (prev === node.cluster.key ? null : node.cluster.key))
                }
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedKey((prev) => (prev === node.cluster.key ? null : node.cluster.key));
                  }
                }}
              >
                {/* Hit target */}
                <circle r={18} fill="transparent" />

                {/* Selection halo */}
                <motion.circle
                  r={node.radius + 5}
                  fill="none"
                  stroke={isStruct ? node.color : '#F5F1E8'}
                  strokeWidth={1.2}
                  initial={false}
                  animate={{
                    opacity: isActive ? 0.85 : 0,
                    scale: isActive ? 1 : 0.75,
                  }}
                  transition={{ duration: 0.22 }}
                />

                {/* Core node */}
                <circle
                  r={node.radius}
                  fill={isStruct ? node.color : '#6E6659'}
                  stroke="#181613"
                  strokeWidth={1.5}
                />

                {/* Crisp label (shown for all nodes in structured mode, only active in raw mode) */}
                {(isStruct || isActive) && (
                  <text
                    x={labelX}
                    y={labelY}
                    textAnchor={labelAlign}
                    fill={isActive ? '#F5F1E8' : 'rgba(245,241,232,0.68)'}
                    fontSize={isActive ? '9.5' : '8.2'}
                    fontWeight={isActive ? 600 : 400}
                    fontFamily="ui-sans-serif, system-ui, sans-serif"
                  >
                    {node.shortLabel}
                  </text>
                )}
              </motion.g>
            );
          })}
        </svg>
      </div>

      {/* Bottom inspection & legend bar */}
      <div className="relative z-10 border-t border-[#F5F1E8]/10 bg-[#141210]/90 px-3.5 py-2.5 sm:px-4">
        <AnimatePresence mode="wait">
          {activeNode ? (
            <motion.div
              key={activeNode.cluster.key}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
              className="flex flex-wrap items-center justify-between gap-2"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{ backgroundColor: activeNode.color }}
                  />
                  <span className="truncate text-xs font-medium text-[#F5F1E8]">
                    {activeNode.cluster.food}
                  </span>
                </div>
                <p className="mt-0.5 truncate font-mono text-[10px] text-[#A89F92]">
                  {activeNode.cluster.meal} · {activeNode.cluster.zone} ·{' '}
                  {formatINR(activeNode.cluster.min)}–{formatINR(activeNode.cluster.max)}
                </p>
              </div>
              <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.08em]">
                <span style={{ color: activeNode.color }}>
                  {gapBadgeLabel(activeNode.gap.status)}
                </span>
                <span className="border-l border-[#F5F1E8]/15 pl-3 text-[#F5F1E8]">
                  Score <strong className="font-semibold">{activeNode.score.D}</strong>/100
                </span>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="scattered-hint"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] text-[#A89F92]"
            >
              <span>Hover or tap any signal to inspect its raw craving record.</span>
              <span className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-[#7A7265]">
                {counts.unmatched} unmatched · {counts.price} price gap · {counts.served} served
              </span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
