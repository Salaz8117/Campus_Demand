import React from 'react';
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
    <div className="bg-white border border-[#E5E7EB] rounded-xl p-5 flex flex-col justify-between">
      <div className="text-xs font-medium text-[#5E6673]">{label}</div>
      <div className="font-display font-bold text-3xl tracking-tight text-[#14171D] tabular-nums mt-2 mb-1">
        {value}
      </div>
      <div className="text-xs text-[#858D99] leading-relaxed">{hint}</div>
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
    orange: 'text-[#C24910]',
    green: 'text-[#16845B]',
    blue: 'text-[#2C5BA8]',
    red: 'text-[#B93835]',
    neutral: 'text-[#5E6673]',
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
    return <p className="text-sm text-[#858D99] py-4">No records yet.</p>;
  }
  return (
    <div className="space-y-3">
      {data.map(([label, val]) => (
        <div
          key={label}
          className="grid grid-cols-[120px_1fr_36px] sm:grid-cols-[140px_1fr_40px] gap-3 items-center text-xs"
        >
          <span className="text-[#4B5563] truncate font-medium">{label}</span>
          <div className="h-2.5 rounded-full bg-[#F0F1F4] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#F36B24] transition-[width] duration-300"
              style={{ width: `${Math.max(val > 0 ? 4 : 0, (val / max) * 100)}%` }}
            />
          </div>
          <span className="text-right font-mono tabular-nums font-semibold text-[#14171D]">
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
    <div className="mt-4 pt-4 border-t border-dashed border-[#E5E7EB]">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <div>
          <p className="text-xs text-[#5E6673]">
            Demand score (D = 0.30V + 0.25R + 0.20W + 0.15G + 0.10F)
          </p>
          <p className="font-display font-bold text-3xl text-[#F36B24] tabular-nums mt-0.5">
            {s.D}
          </p>
        </div>
        <StatusText text={priorityLabel} tone={priorityTone} />
      </div>
      <div className="space-y-2">
        {rows.map(([label, weight, val]) => (
          <div
            key={label}
            className="grid grid-cols-[130px_34px_1fr_32px] gap-2 items-center text-xs"
          >
            <span className="text-[#5E6673] font-medium truncate">{label}</span>
            <span className="text-[#858D99] font-mono tabular-nums">{weight}</span>
            <div className="h-1.5 rounded-full bg-[#F0F1F4] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#F36B24]"
                style={{ width: `${val}%` }}
              />
            </div>
            <span className="text-right font-mono tabular-nums font-semibold text-[#14171D]">
              {val}
            </span>
          </div>
        ))}
      </div>
      <p className="text-[11px] text-[#858D99] mt-2.5">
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
    <div className="flex items-start justify-between gap-4 py-4 border-b border-[#EFEFF1] last:border-b-0">
      <div className="min-w-0 flex-1">
        <div className="font-display font-semibold text-[15px] text-[#14171D] leading-snug">
          {cluster.food} · {cluster.meal}
        </div>
        <div className="text-xs text-[#5E6673] mt-1 leading-relaxed">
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
              <span className="text-[#D1D5DB]" aria-hidden="true">
                ·
              </span>
              <span className="text-[#14171D] font-medium tabular-nums">
                Score {s.D}
              </span>
            </>
          )}
          {tags.length > 0 && (
            <>
              <span className="text-[#D1D5DB]" aria-hidden="true">
                ·
              </span>
              <span className="text-[#2C5BA8]">{tags.join(' / ')}</span>
            </>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => onVote(cluster.key)}
        aria-pressed={voted}
        className={`shrink-0 min-w-[78px] px-3 py-2 rounded-lg border text-center transition-colors cursor-pointer ${
          voted
            ? 'bg-[#FFF1E8] border-[#FCD5BE] text-[#C24910]'
            : 'bg-[#F7F7F5] border-[#E5E7EB] text-[#4B5563] hover:border-[#F36B24] hover:text-[#C24910]'
        }`}
      >
        <div className="text-sm font-bold leading-none tabular-nums">
          {voted ? '▲ ' : '△ '}
          {cluster.interest}
        </div>
        <div className="text-[11px] mt-1 font-medium">
          {voted ? 'Voted' : 'Signal'}
        </div>
      </button>
    </div>
  );
}

export function ExperimentCard({ experiment }: { experiment: MenuExperiment }) {
  const m = experiment.status === 'completed' ? experiment.metrics : experiment.live;

  return (
    <div className="bg-white border border-[#E5E7EB] rounded-xl p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="font-display font-semibold text-[15px] text-[#14171D]">
            {experiment.name}
          </h4>
          <p className="text-xs text-[#5E6673] mt-0.5 tabular-nums">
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

      <p className="text-xs text-[#858D99] mt-2">Target: {experiment.target}</p>

      {m && (
        <div className="grid grid-cols-3 gap-3 mt-4 pt-4 border-t border-[#EFEFF1]">
          <div>
            <div className="font-mono font-semibold text-lg text-[#14171D] tabular-nums">
              {m.orders}
            </div>
            <div className="text-[11px] text-[#858D99]">Orders (sim)</div>
          </div>
          <div>
            <div className="font-mono font-semibold text-lg text-[#14171D] tabular-nums">
              {m.conversion != null ? `${m.conversion}%` : '—'}
            </div>
            <div className="text-[11px] text-[#858D99]">Conversion</div>
          </div>
          <div>
            <div className="font-mono font-semibold text-lg text-[#14171D] tabular-nums">
              {m.repeat != null ? `${m.repeat}%` : '—'}
            </div>
            <div className="text-[11px] text-[#858D99]">Repeat rate</div>
          </div>
          {experiment.status === 'completed' && (
            <>
              <div>
                <div className="font-mono font-semibold text-base text-[#14171D] tabular-nums">
                  {m.rating}
                </div>
                <div className="text-[11px] text-[#858D99]">Avg rating</div>
              </div>
              <div>
                <div className="font-mono font-semibold text-base text-[#14171D] tabular-nums">
                  {m.contribution != null ? formatINR(m.contribution) : '—'}
                </div>
                <div className="text-[11px] text-[#858D99]">Contrib/order</div>
              </div>
              <div>
                <div className="font-mono font-semibold text-base text-[#14171D] tabular-nums">
                  {formatINR(m.orders * experiment.price)}
                </div>
                <div className="text-[11px] text-[#858D99]">GOV (sim)</div>
              </div>
            </>
          )}
        </div>
      )}

      <p className="text-[11px] text-[#858D99] mt-3">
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
          ? 'bg-[#EDF3FC] border-[#D3E2F8] text-[#2C5BA8]'
          : 'bg-[#FFF7F1] border-[#FCDFC9] text-[#8F4A23]'
      }`}
    >
      {children}
    </div>
  );
}
