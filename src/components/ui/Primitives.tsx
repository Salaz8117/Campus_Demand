import React from 'react';
import { LiquidHeartButton } from './MotionPrimitives';
import { useEditorialTheme } from '../../context/ThemeContext';
import type { DemandCluster, MenuExperiment, MenuItem } from '../../types/cml';
import { extractTags, formatINR, gapFor, scoreFor } from '../../lib/domain';

export function KpiCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint: string;
}) {
  return (
    <div className="bg-[var(--cml-surface)] border border-[var(--cml-line)] rounded-xl p-5 flex flex-col justify-between transition-colors duration-300">
      <div className="font-mono text-[10.5px] uppercase tracking-[0.07em] text-[var(--cml-muted)]">{label}</div>
      <div className="font-display font-normal text-3xl sm:text-4xl tracking-[-0.03em] text-[var(--cml-ink)] tabular-nums mt-2 mb-1">
        {value}
      </div>
      <div className="text-xs text-[var(--cml-muted)] leading-relaxed">{hint}</div>
    </div>
  );
}

export function StatusText({
  text,
  tone = 'neutral',
}: {
  text: string;
  tone?: 'orange' | 'green' | 'blue' | 'red' | 'neutral';
}) {
  const colorMap: Record<string, string> = {
    orange: 'text-[var(--cml-status-orange)]',
    green: 'text-[var(--cml-status-accent)]',
    blue: 'text-[var(--cml-status-blue)]',
    red: 'text-[var(--cml-status-red)]',
    neutral: 'text-[var(--cml-muted)]',
  };
  return (
    <span className={`text-xs font-semibold ${colorMap[tone]} whitespace-nowrap`}>
      {text}
    </span>
  );
}

export function BarChart({ data }: { data: [string, number][] }) {
  const max = Math.max(1, ...data.map(([, val]) => val));
  if (!data.length) {
    return <p className="text-sm text-[var(--cml-muted)] py-4">No records yet.</p>;
  }
  return (
    <div className="space-y-3">
      {data.map(([label, val]) => (
        <div
          key={label}
          className="grid grid-cols-[110px_1fr_34px] sm:grid-cols-[140px_1fr_40px] gap-3 items-center text-xs"
        >
          <span className="text-[var(--cml-muted)] truncate font-medium">{label}</span>
          <div className="h-2.5 rounded-full bg-[var(--cml-surface-elevated)] overflow-hidden">
            <div
              className="h-full rounded-full bg-[var(--cml-accent)] transition-[width] duration-300"
              style={{ width: `${Math.max(val > 0 ? 4 : 0, (val / max) * 100)}%` }}
            />
          </div>
          <span className="text-right font-mono tabular-nums font-semibold text-[var(--cml-ink)]">
            {val}
          </span>
        </div>
      ))}
    </div>
  );
}

export function ScoreBreakdown({
  cluster,
  menu,
}: {
  cluster: DemandCluster;
  menu: MenuItem[];
}) {
  const s = scoreFor(cluster, menu);
  const rows: [string, string, number][] = [
    ['Interest (V)', '0.30', s.V],
    ['Signal volume* (R)', '0.25', s.R],
    ['Stated intent (W)', '0.20', s.W],
    ['Menu gap (G)', '0.15', s.G],
    ['Feasibility* (F)', '0.10', s.F],
  ];

  const priorityLabel =
    s.D >= 70 ? 'High priority' : s.D >= 40 ? 'Medium priority' : 'Watch';
  const priorityTone = s.D >= 70 ? 'green' : s.D >= 40 ? 'orange' : 'neutral';

  return (
    <div className="mt-4 pt-4 border-t border-dashed border-[var(--cml-line)]">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <div>
          <p className="font-mono text-[10.5px] text-[var(--cml-muted)]">
            Demand score (D = 0.30V + 0.25R + 0.20W + 0.15G + 0.10F)
          </p>
          <p className="font-display font-normal text-4xl text-[var(--cml-accent)] tabular-nums mt-0.5">
            {s.D}
          </p>
        </div>
        <StatusText text={priorityLabel} tone={priorityTone} />
      </div>
      <div className="space-y-2">
        {rows.map(([label, weight, val]) => (
          <div
            key={label}
            className="grid grid-cols-[120px_34px_1fr_32px] sm:grid-cols-[130px_34px_1fr_32px] gap-2 items-center text-xs"
          >
            <span className="text-[var(--cml-muted)] font-medium truncate">{label}</span>
            <span className="text-[var(--cml-muted)] opacity-75 font-mono tabular-nums">{weight}</span>
            <div className="h-1.5 rounded-full bg-[var(--cml-surface-elevated)] overflow-hidden">
              <div
                className="h-full rounded-full bg-[var(--cml-accent)]"
                style={{ width: `${val}%` }}
              />
            </div>
            <span className="text-right font-mono tabular-nums font-semibold text-[var(--cml-ink)]">
              {val}
            </span>
          </div>
        ))}
      </div>
      <p className="text-[11px] text-[var(--cml-muted)] mt-2.5">
        *R is a request-count proxy, not verified unique-student repetition. F remains neutral until a restaurant validates cost and kitchen capacity.
      </p>
    </div>
  );
}

export function ClusterRow({
  cluster,
  menu,
  voted,
  onVote,
  showScore = false,
}: {
  cluster: DemandCluster;
  menu: MenuItem[];
  voted: boolean;
  onVote: (key: string) => void;
  showScore?: boolean;
}) {
  const { theme } = useEditorialTheme();
  const g = gapFor(cluster, menu);
  const s = scoreFor(cluster, menu);
  const tags = cluster.items[0] ? extractTags(cluster.items[0]) : [];
  const gapTone =
    g.status === 'served' ? 'green' : g.status === 'price' ? 'orange' : 'red';
  const gapShort =
    g.status === 'served'
      ? 'Served in demo menu'
      : g.status === 'price'
      ? 'Budget gap'
      : 'No match found';

  return (
    <div className="flex items-start justify-between gap-4 py-4 border-b border-[var(--cml-line)] last:border-b-0">
      <div className="min-w-0 flex-1">
        <div className="font-display font-normal text-[17px] text-[var(--cml-ink)] leading-snug">
          {cluster.food} · {cluster.meal}
        </div>
        <div className="text-xs text-[var(--cml-muted)] mt-1 leading-relaxed">
          {cluster.cuisine}
          {cluster.diet !== 'No preference' ? ` · ${cluster.diet}` : ''}
          {' · '}
          <span className="tabular-nums font-mono">
            {formatINR(cluster.min)}–{formatINR(cluster.max)}
          </span>
          {' · '}
          {cluster.time} · {cluster.zone} · {cluster.count} signal
          {cluster.count === 1 ? '' : 's'}
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-2 text-xs">
          <StatusText text={gapShort} tone={gapTone} />
          {showScore && (
            <>
              <span className="text-[var(--cml-line-strong)]" aria-hidden="true">
                ·
              </span>
              <span className="text-[var(--cml-ink)] font-medium tabular-nums">
                Score {s.D}
              </span>
            </>
          )}
          {tags.length > 0 && (
            <>
              <span className="text-[var(--cml-line-strong)]" aria-hidden="true">
                ·
              </span>
              <span className="text-[var(--cml-status-blue)]">{tags.join(' / ')}</span>
            </>
          )}
        </div>
      </div>

      <div className="shrink-0 pt-0.5">
        <LiquidHeartButton
          active={voted}
          count={cluster.interest}
          label={voted ? 'Voted' : 'Vote'}
          onToggle={() => onVote(cluster.key)}
          tone={theme}
        />
      </div>
    </div>
  );
}

export function ExperimentCard({ experiment }: { experiment: MenuExperiment }) {
  const m = experiment.status === 'completed' ? experiment.metrics : experiment.live;

  return (
    <div className="bg-[var(--cml-surface)] border border-[var(--cml-line)] rounded-xl p-5 transition-colors duration-300">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="font-display font-normal text-[18px] text-[var(--cml-ink)]">
            {experiment.name}
          </h4>
          <p className="text-xs text-[var(--cml-muted)] mt-0.5 tabular-nums">
            {experiment.restaurant} · target {formatINR(experiment.price)}
          </p>
        </div>
        <StatusText
          text={
            experiment.status === 'completed'
              ? 'Completed (simulated)'
              : `Day ${experiment.ageDays} of ${experiment.days} (simulated)`
          }
          tone={experiment.status === 'completed' ? 'green' : 'orange'}
        />
      </div>

      <p className="text-xs text-[var(--cml-muted)] mt-2">Target: {experiment.target}</p>

      {m && (
        <div className="grid grid-cols-3 gap-3 mt-4 pt-4 border-t border-[var(--cml-line)]">
          <div>
            <div className="font-mono font-semibold text-lg text-[var(--cml-ink)] tabular-nums">
              {m.orders}
            </div>
            <div className="text-[11px] text-[var(--cml-muted)]">Orders (sim)</div>
          </div>
          <div>
            <div className="font-mono font-semibold text-lg text-[var(--cml-ink)] tabular-nums">
              {m.conversion != null ? `${m.conversion}%` : '—'}
            </div>
            <div className="text-[11px] text-[var(--cml-muted)]">Conversion</div>
          </div>
          <div>
            <div className="font-mono font-semibold text-lg text-[var(--cml-ink)] tabular-nums">
              {m.repeat != null ? `${m.repeat}%` : '—'}
            </div>
            <div className="text-[11px] text-[var(--cml-muted)]">Repeat rate</div>
          </div>
          {experiment.status === 'completed' && (
            <>
              <div>
                <div className="font-mono font-semibold text-base text-[var(--cml-ink)] tabular-nums">
                  {m.rating}
                </div>
                <div className="text-[11px] text-[var(--cml-muted)]">Avg rating</div>
              </div>
              <div>
                <div className="font-mono font-semibold text-base text-[var(--cml-ink)] tabular-nums">
                  {m.contribution != null ? formatINR(m.contribution) : '—'}
                </div>
                <div className="text-[11px] text-[var(--cml-muted)]">Contrib/order</div>
              </div>
              <div>
                <div className="font-mono font-semibold text-base text-[var(--cml-ink)] tabular-nums">
                  {formatINR(m.orders * experiment.price)}
                </div>
                <div className="text-[11px] text-[var(--cml-muted)]">GOV (sim)</div>
              </div>
            </>
          )}
        </div>
      )}

      <p className="text-[11px] text-[var(--cml-muted)] opacity-80 mt-3">
        Simulated demonstration metrics — not live Swiggy transactions.
      </p>
    </div>
  );
}

export function HonestyNotice({
  children,
  tone = 'warm',
}: {
  children: React.ReactNode;
  tone?: 'warm' | 'info';
}) {
  return (
    <div
      className={`rounded-xl px-4 py-3 text-xs leading-relaxed border ${
        tone === 'info'
          ? 'bg-[var(--cml-info-bg)] border-[var(--cml-info-border)] text-[var(--cml-info-text)]'
          : 'bg-[var(--cml-warm-bg)] border-[var(--cml-warm-border)] text-[var(--cml-warm-text)]'
      }`}
    >
      {children}
    </div>
  );
}
