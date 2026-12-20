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
    <div className="bg-white border border-[#DDD4C2] rounded-xl p-5 flex flex-col justify-between">
      <div className="font-mono text-[10.5px] uppercase tracking-[0.07em] text-[#5E574C]">{label}</div>
      <div className="font-display font-normal text-4xl tracking-[-0.03em] text-[#11100E] tabular-nums mt-2 mb-1">
        {value}
      </div>
      <div className="text-xs text-[#7A7265] leading-relaxed">{hint}</div>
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
    orange: 'text-[#8c4f10]',
    green: 'text-[#D95F24]',
    blue: 'text-[#1e4d6b]',
    red: 'text-[#9E2D2A]',
    neutral: 'text-[#5E574C]',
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
          <span className="text-[#5E574C] truncate font-medium">{label}</span>
          <div className="h-2.5 rounded-full bg-[#EAE2D3] overflow-hidden">
            <div
              className="h-full rounded-full bg-[#D95F24] transition-[width] duration-300"
              style={{ width: `${Math.max(val > 0 ? 4 : 0, (val / max) * 100)}%` }}
            />
          </div>
          <span className="text-right font-mono tabular-nums font-semibold text-[#11100E]">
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
    <div className="mt-4 pt-4 border-t border-dashed border-[#DDD4C2]">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
        <div>
          <p className="font-mono text-[10.5px] text-[#5E574C]">
            Demand score (D = 0.30V + 0.25R + 0.20W + 0.15G + 0.10F)
          </p>
          <p className="font-display font-normal text-4xl text-[#D95F24] tabular-nums mt-0.5">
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
            <span className="text-[#5E574C] font-medium truncate">{label}</span>
            <span className="text-[#7A7265] font-mono tabular-nums">{weight}</span>
            <div className="h-1.5 rounded-full bg-[#EAE2D3] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#D95F24]"
                style={{ width: `${val}%` }}
              />
            </div>
            <span className="text-right font-mono tabular-nums font-semibold text-[#11100E]">
              {val}
            </span>
          </div>
        ))}
      </div>
      <p className="text-[11px] text-[#7A7265] mt-2.5">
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
    <div className="flex items-start justify-between gap-4 py-4 border-b border-[#EAE2D3] last:border-b-0">
      <div className="min-w-0 flex-1">
        <div className="font-display font-normal text-[17px] text-[#11100E] leading-snug">
          {cluster.food} · {cluster.meal}
        </div>
        <div className="text-xs text-[#5E574C] mt-1 leading-relaxed">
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
              <span className="text-[#DDD4C2]" aria-hidden="true">
                ·
              </span>
              <span className="text-[#11100E] font-medium tabular-nums">
                Score {s.D}
              </span>
            </>
          )}
          {tags.length > 0 && (
            <>
              <span className="text-[#DDD4C2]" aria-hidden="true">
                ·
              </span>
              <span className="text-[#1e4d6b]">{tags.join(' / ')}</span>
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
            ? 'bg-[#D95F24] border-[#D95F24] text-[#F5F1E8]'
            : 'bg-[#F5F1E8] border-[#DDD4C2] text-[#5E574C] hover:border-[#D95F24] hover:text-[#11100E]'
        }`}
      >
        <div className="text-sm font-bold leading-none tabular-nums font-mono">
          {voted ? '▲ ' : '△ '}
          {cluster.interest}
        </div>
        <div className="text-[10.5px] mt-1 font-medium">
          {voted ? 'Voted' : 'Signal'}
        </div>
      </button>
    </div>
  );
}

export function ExperimentCard({ experiment }: { experiment: MenuExperiment }) {
  const m = experiment.status === 'completed' ? experiment.metrics : experiment.live;

  return (
    <div className="bg-white border border-[#DDD4C2] rounded-xl p-5">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h4 className="font-display font-normal text-[18px] text-[#11100E]">
            {experiment.name}
          </h4>
          <p className="text-xs text-[#5E574C] mt-0.5 tabular-nums">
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

      <p className="text-xs text-[#7A7265] mt-2">Target: {experiment.target}</p>

      {m && (
        <div className="grid grid-cols-3 gap-3 mt-4 pt-4 border-t border-[#EAE2D3]">
          <div>
            <div className="font-mono font-semibold text-lg text-[#11100E] tabular-nums">
              {m.orders}
            </div>
            <div className="text-[11px] text-[#7A7265]">Orders (sim)</div>
          </div>
          <div>
            <div className="font-mono font-semibold text-lg text-[#11100E] tabular-nums">
              {m.conversion != null ? `${m.conversion}%` : '—'}
            </div>
            <div className="text-[11px] text-[#7A7265]">Conversion</div>
          </div>
          <div>
            <div className="font-mono font-semibold text-lg text-[#11100E] tabular-nums">
              {m.repeat != null ? `${m.repeat}%` : '—'}
            </div>
            <div className="text-[11px] text-[#7A7265]">Repeat rate</div>
          </div>
          {experiment.status === 'completed' && (
            <>
              <div>
                <div className="font-mono font-semibold text-base text-[#11100E] tabular-nums">
                  {m.rating}
                </div>
                <div className="text-[11px] text-[#7A7265]">Avg rating</div>
              </div>
              <div>
                <div className="font-mono font-semibold text-base text-[#11100E] tabular-nums">
                  {m.contribution != null ? formatINR(m.contribution) : '—'}
                </div>
                <div className="text-[11px] text-[#7A7265]">Contrib/order</div>
              </div>
              <div>
                <div className="font-mono font-semibold text-base text-[#11100E] tabular-nums">
                  {formatINR(m.orders * experiment.price)}
                </div>
                <div className="text-[11px] text-[#7A7265]">GOV (sim)</div>
              </div>
            </>
          )}
        </div>
      )}

      <p className="text-[11px] text-[#7A7265] mt-3">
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
          ? 'bg-[#eef4f6] border-[#c7dbe1] text-[#1e4d6b]'
          : 'bg-[#EAE2D3] border-[#D6CCB8] text-[#11100E]'
      }`}
    >
      {children}
    </div>
  );
}
